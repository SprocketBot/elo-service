import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { newElosForRankouts, salaryLookup, skillGroupDownThresholds, skillGroupSoftDownThresholds, skillGroupUpThresholds } from './elo.thresholds';
import { EloInput, DegreeOfStiffness, GameMode, SeriesStatsPayload, SkillGroups, RankoutPayload, SalaryPayloadItem, NUM_SKILL_GROUPS, MatchSummary, SalaryJobPayload } from './elo.types';
import { InjectQueue, Process, Processor } from "@nestjs/bull";
import { Job, Queue } from 'bull';

Injectable()
@Processor("elo")
export class EloService {
    private readonly logger = new Logger(EloService.name);

    constructor(
        private readonly dbService: DatabaseService,
        @InjectQueue("elo") private eloQueue: Queue
    ) {
    }

    probabilityOfWin(playerElo: number, opponentElo: number): number {
        return 1.0 / (1.0 + Math.pow(10, (opponentElo - playerElo) / 400.0));
    }

    fGD(goalDiff: number): number {
        if (goalDiff == 0) return 0.;
        return Math.log10(Math.abs(goalDiff)) + 1.0;
    }

    getKFactors(isScrim: boolean): number {
        return isScrim ? 6 : 12;
    }

    newPlayerElo(payload: EloInput): number {
        const winMod = payload.isWin ? 1.0 : -1.0;
        const probMod = payload.isWin ? (1.0 - payload.winProb) : (0.0 - payload.winProb);
        const gdFac = this.fGD(payload.goalDiff);
        const kFac = this.getKFactors(payload.isScrim);

        let tempElo = payload.oldElo + (gdFac * kFac * payload.numPlayers * probMod) * (1 + (winMod * (payload.mvpr - (1 / payload.numPlayers))));
        tempElo = (tempElo < 50.0) ? 50.0 : tempElo;
        tempElo = (tempElo > 3000.0) ? 3000.0 : tempElo;
        return tempElo;
    }

    async processRound(gs: MatchSummary, gameMode: GameMode, isScrim: boolean): Promise<string> {
        const allPlayers = [...gs.orange.map(p => p.id), ...gs.blue.map(p => p.id)];
        const orangeElos = await Promise.all(gs.orange.map(async p => await this.dbService.getEloByPlayerId(p.id)));
        const blueElos = await Promise.all(gs.blue.map(async p => await this.dbService.getEloByPlayerId(p.id)));
        const avgOrangeElo = orangeElos.reduce((a, b) => a + b, 0) / orangeElos.length || 0;
        const avgBlueElo = blueElos.reduce((a, b) => a + b, 0) / blueElos.length || 0;
        const orangeMVPRs = gs.orange.map(p => p.mvpr);
        const blueMVPRs = gs.blue.map(p => p.mvpr);
        const allMVPRs = [...orangeMVPRs, ...blueMVPRs];

        const winProbs = [this.probabilityOfWin(avgOrangeElo, avgBlueElo),
        this.probabilityOfWin(avgBlueElo, avgOrangeElo)]; // would be cool to broadcast this to the same length
        const allElos = [...orangeElos, ...blueElos];
        const numPlayers = gameMode === GameMode.DOUBLES ? 2 : 3;
        const gd = gs.scoreOrange - gs.scoreBlue;

        // build stats objects
        this.logger.verbose(`Starting to build inputs. allElos: ${JSON.stringify(allElos)}`);
        let inputs: Array<EloInput> = [];
        for (var i = 0; i < allElos.length; i++) {
            inputs.push({
                oldElo: allElos[i],
                goalDiff: (i < numPlayers) ? gd : - gd,
                numPlayers: numPlayers,
                mvpr: allMVPRs[i],
                winProb: (i < numPlayers) ? winProbs[0] : winProbs[1],
                isWin: (i < numPlayers) ? gs.orangeWon : !gs.orangeWon,
                isScrim: isScrim,
            })
        }

        // Calculate new elos for each player
        this.logger.verbose(`Using inputs for elo calcs: ${JSON.stringify(inputs)}`);
        const newElos = inputs.map(i => this.newPlayerElo(i));
        this.logger.verbose(`New elos for round: ${JSON.stringify(newElos)}`)

        // And save them to the database
        let edUIDs: Array<string> = [];
        for (var i = 0; i < allPlayers.length; i++) {
            this.logger.verbose(`Setting elo for match ${gs.id}, player ${allPlayers[i]}, with elo ${newElos[i]}`);
            const edUID = await this.dbService.setEloByPlayerId(allPlayers[i], newElos[i]);
            edUIDs.push(edUID);
        }

        // Save the round to the database
        const uidResult = await this.dbService.saveRoundWithEloDatum(gs, edUIDs, gameMode, isScrim);
        this.logger.verbose(`UID Result from round within processSeries: ${uidResult}`);
        return uidResult;
    }

    @Process("series")
    async runSeries(job: Job): Promise<string> {
        this.logger.verbose(`Processing series with data ${JSON.stringify(job)}`);
        const results = await this.processSeries(job.data.match);
        this.logger.verbose("Series processed successfully");
        return results;
    }

    async processSeries(payload: SeriesStatsPayload): Promise<string> {
        this.logger.verbose(`Processing series stats and elo for series payload: ${JSON.stringify(payload)}`);
        let roundUIDs = [];
        let i = 0;
        for (i = 0; i < payload.numGames; i++) {
            const uid = await this.processRound(payload.gameStats[i], payload.gameMode, payload.isScrim);
            this.logger.verbose(`Adding uid ${uid} to rounds list`);
            roundUIDs.push(uid);
        }

        // Save the whole series to the database
        return await this.dbService.saveSeriesWithRounds(payload, roundUIDs);
    }

    @Process("salaries")
    async runSalaries(job: Job) {
        this.logger.verbose(`Running job from core with inputs: ${JSON.stringify(job)}`);
        return await this.processSalaries(job.data.doRankouts);
    }

    async processSalaries(alsoDoRankouts: boolean): Promise<SalaryJobPayload> {
        // Called into from elo resolver
        const skillgroups = new Array(NUM_SKILL_GROUPS).fill(null).map((_, i) => i);

        this.logger.verbose(`Running salaries for skill groups ${skillgroups}. DoRankouts is ${alsoDoRankouts}`);

        // Run through each skill group
        const payload = await Promise.all(skillgroups.map(async sg => {
            // Then each player in skill group
            const players = await this.dbService.getPlayersInSkillGroup(sg);
            return await Promise.all(players.map(async p => {
                // Compare latest elo with thresholds for new salary (and
                // rankup/down)
                // This elo needs to be the *salary* ELO. 
                const elo = await this.dbService.getSalaryEloByPlayerId(p.pid);
                const sal = this.getSalaryByEloAndLeague(elo, sg);

                let deltaP: SalaryPayloadItem;
                if (alsoDoRankouts) {
                    // - Single payload: { [playerId, newSalary, sgDelta
                    //   (-1/0/+1), degreeOfStiffness]}
                    deltaP = {
                        playerId: p.pid,
                        ...(await this.checkRankouts(p.pid, sal, elo, sg))
                    };
                } else {
                    deltaP = {
                        playerId: p.pid,
                        newSalary: sal,
                        sgDelta: 0,
                        degreeOfStiffness: DegreeOfStiffness.SOFT
                    };
                }

                // Adjust salary and skill group in DB
                await this.dbService.setSkillGroupAndSalary(deltaP);

                return deltaP;
            }));
        }))
        // Return a big fat payload with deltas
        this.logger.verbose(`Returning salary payload: ${JSON.stringify(payload)}`);
        return {jobType: "salaries", data: payload};
    }

    getSalaryByEloAndLeague(elo: number, skillGroup: SkillGroups): number {
        this.logger.verbose(`Looking up salary in skillGroup ${skillGroup} with ${elo}.`);
        const eloMins = salaryLookup.get(skillGroup) as Map<number, number>;

        if (!eloMins) {
            throw new Error(`Unable to find skill group ${skillGroup}`);
        }
        for (const min of eloMins.keys()) {
            if (elo >= min) {
                return eloMins.get(min) as number;
            }
        }

        throw new Error(`Unable to find matching salary for elo ${elo} in skill group ${skillGroup}`);
    }

    async checkRankouts(pid: number, sal: number, elo: number, skillGroup: SkillGroups): Promise<RankoutPayload> {
        if (elo > skillGroupUpThresholds.get(skillGroup)) {
            const newElo = newElosForRankouts.get(skillGroup+1)[0];
            const sal = this.getSalaryByEloAndLeague(newElo, skillGroup+1);
            await this.dbService.setEloByPlayerId(pid, newElo);
            return { newSalary: sal, sgDelta: 1, degreeOfStiffness: DegreeOfStiffness.SOFT };
        }

        if (elo < skillGroupDownThresholds.get(skillGroup)) {
            const newElo = newElosForRankouts.get(skillGroup-1)[1];
            const sal = this.getSalaryByEloAndLeague(newElo, skillGroup-1);
            await this.dbService.setEloByPlayerId(pid, newElo);
            return { newSalary: sal, sgDelta: -1, degreeOfStiffness: DegreeOfStiffness.HARD };
        }

        if (elo < skillGroupSoftDownThresholds.get(skillGroup)) {
           return { newSalary: sal, sgDelta: -1, degreeOfStiffness: DegreeOfStiffness.SOFT };
        }

        return { newSalary: sal, sgDelta: 0, degreeOfStiffness: DegreeOfStiffness.SOFT };
    }

    @Process("ncps")
    async runNCPs(job: Job) {
        this.logger.verbose(`Running NCP job from core with inputs: ${JSON.stringify(job)}`);
        return await this.recalcNCPs(job.data.replayIds, job.data.isNcp);
    }

    async recalcNCPs(replayIds: number[], isNcp: boolean) {
        this.logger.verbose(`Finding connected replays...`);

        // const connectedReplayIds = await this.eloDbService.getConnectedReplayIds(replayIds);
        // this.logger.verbose(`Found ${connectedReplayIds.length} connected replays...`);

        // for (const replay of replays) {
        //     if (replay.isDummy) continue;

        //     // Set elo connected to this replayId to their previous node elo, removing any affect on elo from this replay
        //     const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(replay.id, ["previousNode"]);

        //     for (const ed of batchEloData.values()) {
        //         if (!ed.previousNode) throw new Error(`Error setting replayId=${replay.id} to NCP because related EloData with id=${ed.id} has no previous node.`);
        //         ed.elo = ed.previousNode.elo;
        //         await this.eloDbService.updateEloData({elo: ed.previousNode.elo}, ed.id);
        //     }
        // }
        // this.logger.verbose(`(${r}) Processing connected replays...`);

        // // For each connected replayId
        // for (const rId of connectedReplayIds) {
        //     this.logger.verbose(`(${r}) Processing replayId=${rId}...`);

        //     const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(rId);
        //     const newBatchEloData = await this.calculatePlayerElos(rId, true);

        //     // Reassign the elo on each EloData to the new calculated Elo
        //     for (const ed of batchEloData.values()) {
        //         const newElo = newBatchEloData.get(ed.player.id);
        //         if (!newElo) throw new Error(`Error reassigning Elo for playerId=${ed.player.id} on replayId=${rId} when marking replayIds=[${replayIds.join(", ")}] as ncp=${isNcp}.`);
        //         await this.eloDbService.updateEloData({elo: newElo.elo}, ed.id);
        //     }
        // }

        this.logger.verbose(`End markReplaysNcp`);

    }
}
