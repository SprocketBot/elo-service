import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { salaryLookup, skillGroupDownThresholds, skillGroupSoftDownThresholds, skillGroupUpThresholds } from './elo.thresholds';
import { EloInput, DegreeOfStiffness, GameMode, SeriesStatsPayload, SkillGroups, RankoutPayload, SalaryPayloadItem, NUM_SKILL_GROUPS, MatchSummary } from './elo.types';

@Injectable()
export class EloService {
    private readonly logger = new Logger(EloService.name);
    
    constructor(private readonly dbService: DatabaseService) { 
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

        return payload.oldElo + (gdFac * kFac * payload.numPlayers * probMod) * (1 + (winMod * (payload.mvpr - (1 / payload.numPlayers))));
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
                    goalDiff: (i < numPlayers)? gd : - gd,
                    numPlayers: numPlayers,
                    mvpr: allMVPRs[i],
                    winProb: (i < numPlayers)? winProbs[0] : winProbs[1], 
                    isWin: (i < numPlayers)? gs.orangeWon : !gs.orangeWon,
                    isScrim: isScrim,
                })
            }

            // Calculate new elos for each player
            this.logger.verbose(`Using inputs for elo calcs: ${JSON.stringify(inputs)}`);
            const newElos = inputs.map(i => this.newPlayerElo(i));
            this.logger.verbose(`New elos for round: ${JSON.stringify(newElos)}`)

            // And save them to the database
            let edUIDs : Array<string> = [];
            for (var i = 0; i < allPlayers.length; i++) {
                this.logger.verbose(`Setting elo for match ${gs.id}, player ${allPlayers[i]}, with elo ${newElos[i]}`);
                const edUID = await this.dbService.setEloByPlayerId(allPlayers[i], newElos[i]);
                edUIDs.push(edUID);
            }

            // Save the round to the database
            const uidResult = await this.dbService.saveRoundWithEloDatum(gs, edUIDs);
            this.logger.verbose(`UID Result from round within processSeries: ${uidResult}`);
            return uidResult;
    }

    async processSeries(payload: SeriesStatsPayload): Promise<string> {
        this.logger.verbose(`Processing series stats and elo for series payload: ${JSON.stringify(payload)}`);
        let roundUIDs = [];
        let i=0;
        for (i=0; i< payload.numGames; i++) {
            //const uid = await rounds[i];
            const uid = await this.processRound(payload.gameStats[i], payload.gameMode, payload.isScrim);
            this.logger.verbose(`Adding uid ${uid} to rounds list`);
            roundUIDs.push(uid);
        }

        // Save the whole series to the database
        return await this.dbService.saveSeriesWithRounds(payload, roundUIDs);
    }

    async processSalaries(alsoDoRankouts: boolean): Promise<Array<Array<SalaryPayloadItem>>> {
        // Called into from elo resolver
        const skillgroups = new Array(NUM_SKILL_GROUPS).fill(null).map((_,i) => i);

        this.logger.verbose(`Running salaries for skill groups ${skillgroups}. DoRankouts is ${alsoDoRankouts}`);

        // Run through each skill group
        const payload = await Promise.all(skillgroups.map( async sg => { 
                // Then each player in skill group
                const players = await this.dbService.getPlayersInSkillGroup(sg);
                return await Promise.all(players.map( async p => {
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
                            newSalary: sal, 
                            ...this.checkRankouts(elo, sg)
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
        return payload;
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

    checkRankouts(elo:number, skillGroup: SkillGroups): RankoutPayload {
        if (elo > skillGroupUpThresholds.get(skillGroup)) {
            return { sgDelta: 1, degreeOfStiffness: DegreeOfStiffness.SOFT };
        }

        if (elo < skillGroupDownThresholds.get(skillGroup)) {
            return { sgDelta: -1, degreeOfStiffness: DegreeOfStiffness.HARD };
        }

        if (elo < skillGroupSoftDownThresholds.get(skillGroup)) {
            return { sgDelta: -1, degreeOfStiffness: DegreeOfStiffness.SOFT };
        }

        return { sgDelta: 0, degreeOfStiffness: DegreeOfStiffness.SOFT};
    }

}
