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

    async calcNewElosForRound(gs: MatchSummary, gameMode: GameMode, isScrim: boolean): Promise<number[]> {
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

        return newElos;
    }

    async processRound(gs: MatchSummary, gameMode: GameMode, isScrim: boolean): Promise<string> {
        const allPlayers = [...gs.orange.map(p => p.id), ...gs.blue.map(p => p.id)];
        const newElos = await this.calcNewElosForRound(gs, gameMode, isScrim);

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
                const elo = await this.dbService.getSalaryEloByPlayerId(p["Player.id"]);
                const sal = this.getSalaryByEloAndLeague(elo, sg);

                let deltaP: SalaryPayloadItem;
                if (alsoDoRankouts) {
                    // - Single payload: { [playerId, newSalary, sgDelta
                    //   (-1/0/+1), degreeOfStiffness]}
                    deltaP = {
                        playerId: p["Player.id"],
                        ...(await this.checkRankouts(p["Player.id"], sal, elo, sg))
                    };
                } else {
                    deltaP = {
                        playerId: p["Player.id"],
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

    async recalcNCPs(roundIds: number[], isNcp: boolean) {
        const r = Math.floor(Math.random()*10000);
        this.logger.verbose(`Finding connected rounds...`);

        const connectedRoundIds = await this.dbService.getConnectedRounds(roundIds);
        this.logger.verbose(`Found ${connectedRoundIds.length} connected rounds...`);

        if (isNcp) {
            // Do the actual NCP: set Elo from these rounds to their previous values.
            for (const roundId of roundIds) {
                // Set elo connected to this roundId to their previous node elo, removing any affect on elo from this round
                const roundAndEloData = await this.dbService.getRoundWithEloData(roundId);

                for (const ed of roundAndEloData.elodata) {
                    if (!ed["EloDatum.previous"]) throw new Error(`Error setting roundId=${roundId} to NCP because related EloData with id=${ed.uid} has no previous node.`);
                    await this.dbService.setEloByUid(ed.uid, ed["EloDatum.previous"]["EloDatum.elo"]);
                }
            }
        } else {
            // Add roundIds to connectedRoundIds
            connectedRoundIds.unshift(...roundIds);
        }

        this.logger.verbose(`(${r}) Processing connected rounds...`);

        // For each connected roundId
        for (const rId of connectedRoundIds) {
            this.logger.verbose(`(${r}) Processing roundId=${rId}...`);

            // This elo service process will be different than that from MLEDB
            // First, get the MatchSummary object from the DB, along with
            // GameMode and IsScrim
            const roundMetadata = await this.dbService.getRoundMetadataById(rId);
            const gs: MatchSummary = {
                id: roundMetadata.id,
                orangeWon: roundMetadata.orangeWon,
                scoreOrange: roundMetadata.scoreOrange,
                scoreBlue: roundMetadata.scoreBlue,
                blue: roundMetadata.blue,
                orange: roundMetadata.orange
            };

            const roundEloData = await this.dbService.getRoundWithEloData(rId);

            // Next, call calcNewElosForRound to, well, get the new elos for
            // this round for each player
            const newElos = await this.calcNewElosForRound(gs, roundMetadata.gameMode, roundMetadata.isScrim);
            const allPlayers = [...gs.orange.map(p => p.id), ...gs.blue.map(p => p.id)];

            let edUids: string[] = [];
            for (const player of allPlayers) {
                for (const ed of roundEloData.elodata) {
                    if (ed.player.pid === player) {
                        edUids.push(ed.uid);
                    }
                }
            }

            let i: number;
            for (i=0; i<edUids.length; i++) {
                await this.dbService.setEloByUid(edUids[i], newElos[i]);
            }
        }

        this.logger.verbose(`${r} End recalcNcps`);
    }
}
