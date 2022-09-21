import {
    Injectable, Logger,
} from "@nestjs/common";
import type {Txn} from "dgraph-js";

import {CrudService} from "../database/crud/crud.service";
import {DatabaseService} from "../database/database.service";
import type {
    CalculateEloForMatchInput,
    ManualSkillGroupChange,
    MatchSummary,
    NewPlayer,
    NewPlayerBySalary,
    SalaryPayloadItem,
} from "../elo-connector";
import {
    DegreeOfStiffness,
    GameMode,
    SkillGroupDelta,
} from "../elo-connector";
import {
    newElosForRankouts,
    salaryLookup,
    salaryToElo,
    skillGroupDownThresholds,
    skillGroupSoftDownThresholds,
    skillGroupUpThresholds,
} from "./elo.thresholds";
import type {EloInput} from "./elo.types";
import {NUM_SKILL_GROUPS, SkillGroups} from "./elo.types";

@Injectable()
export class EloService {
    private readonly logger = new Logger(EloService.name);

    constructor(
        private readonly dbService: DatabaseService,
        private readonly crud: CrudService,
    ) {}

    probabilityOfWin(playerElo: number, opponentElo: number): number {
        return 1.0 / (1.0 + Math.pow(10, (opponentElo - playerElo) / 400.0));
    }

    fGD(goalDiff: number): number {
        if (goalDiff === 0) return 0.0;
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

        let tempElo = payload.oldElo + ((gdFac * kFac * payload.numPlayers * probMod) * (1 + (winMod * (payload.mvpr - (1 / payload.numPlayers)))));
        tempElo = (tempElo < 50.0) ? 50.0 : tempElo;
        tempElo = (tempElo > 3000.0) ? 3000.0 : tempElo;
        return tempElo;
    }

    async calcNewElosForRound(gs: MatchSummary, gameMode: GameMode, isScrim: boolean, txn: Txn): Promise<number[]> {
        const orangeElos: number[] = [];
        const blueElos: number[] = [];

        for (const player of gs.orange) {
            orangeElos.push(await this.dbService.getEloByPlayerId(txn, player.id));
        }

        for (const player of gs.blue) {
            blueElos.push(await this.dbService.getEloByPlayerId(txn, player.id));
        }
        
        const avgOrangeElo = orangeElos.reduce((a, b) => a + b, 0) / orangeElos.length || 0;
        const avgBlueElo = blueElos.reduce((a, b) => a + b, 0) / blueElos.length || 0;
        const orangeMVPRs = gs.orange.map(p => p.mvpr);
        const blueMVPRs = gs.blue.map(p => p.mvpr);
        const allMVPRs = [...orangeMVPRs, ...blueMVPRs];

        const sumOrange = orangeMVPRs.reduce((a, b) => a + b, 0);
        const sumBlue = blueMVPRs.reduce((a, b) => a + b, 0);

        const sumMVPRs: number[] = [];
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        for (const _ of orangeMVPRs) {
            sumMVPRs.push(sumOrange);
        }
        for (let i = orangeMVPRs.length;i < (orangeMVPRs.length + blueMVPRs.length);i++) {
            sumMVPRs.push(sumBlue);
        }

        const winProbs = [this.probabilityOfWin(avgOrangeElo, avgBlueElo),
            this.probabilityOfWin(avgBlueElo, avgOrangeElo)]; // would be cool to broadcast this to the same length
        const allElos = [...orangeElos, ...blueElos];
        const numPlayers = gameMode === GameMode.DOUBLES ? 2 : 3;
        const gd = gs.scoreOrange - gs.scoreBlue;

        // build stats objects
        this.logger.verbose(`Starting to build inputs. allElos: ${JSON.stringify(allElos)}`);
        const inputs: EloInput[] = [];
        for (let i = 0;i < allElos.length;i++) {
            inputs.push({
                oldElo: allElos[i],
                goalDiff: (i < numPlayers) ? gd : -gd,
                numPlayers: numPlayers,
                mvpr: allMVPRs[i] / sumMVPRs[i],
                winProb: (i < numPlayers) ? winProbs[0] : winProbs[1],
                isWin: (i < numPlayers) ? gs.orangeWon : !gs.orangeWon,
                isScrim: isScrim,
            });
        }

        // Calculate new elos for each player
        this.logger.verbose(`Using inputs for elo calcs: ${JSON.stringify(inputs)}`);
        const newElos = inputs.map(i => this.newPlayerElo(i));
        this.logger.verbose(`New elos for round: ${JSON.stringify(newElos)}`);

        return newElos;
    }

    async processRound(gs: MatchSummary, gameMode: GameMode, isScrim: boolean, txn: Txn): Promise<string> {
        const allPlayers = [...gs.orange.map(p => p.id), ...gs.blue.map(p => p.id)];
        const newElos = await this.calcNewElosForRound(gs, gameMode, isScrim, txn);

        // And save them to the database
        const edUIDs: string[] = [];
        for (let i = 0;i < allPlayers.length;i++) {
            this.logger.verbose(`Setting elo for match ${gs.id}, player ${allPlayers[i]}, with elo ${newElos[i]}`);
            
            const edUID = await this.dbService.setEloByPlayerId(txn, allPlayers[i], newElos[i]);
            edUIDs.push(edUID);
        }

        // Save the round to the database
        const uidResult = await this.dbService.saveRoundWithEloDatum(txn, gs, edUIDs, gameMode, isScrim);
        
        this.logger.verbose(`UID Result from round within processSeries: ${uidResult}`);

        return uidResult;
    }

    async processSeries(payload: CalculateEloForMatchInput, txn: Txn): Promise<string> {
        this.logger.verbose(`Processing series stats and elo for series payload: ${JSON.stringify(payload)}`);
        
        const roundUIDs: string[] = [];
        
        for (const round of payload.gameStats) {
            const uid = await this.processRound(round, payload.gameMode, payload.isScrim, txn);
            
            this.logger.verbose(`Adding uid ${uid} to rounds list`);
            
            roundUIDs.push(uid);
        }

        // Save the whole series to the database
        const result = await this.dbService.saveSeriesWithRounds(txn, payload, roundUIDs);
        return result;
    }

    async processSalaries(alsoDoRankouts: boolean): Promise<SalaryPayloadItem[][]> {
        // Called into from elo resolver
        const skillgroups = new Array(NUM_SKILL_GROUPS).fill(null)
            .map((_, i) => i + 1);

        this.logger.verbose(`Running salaries for skill groups ${skillgroups}. DoRankouts is ${alsoDoRankouts}`);

        // Run through each skill group
        const payload = await Promise.all(skillgroups.map(async sg => {
            // Then each player in skill group
            const txn = this.crud.getTransaction();
            const players = await this.dbService.getPlayersInSkillGroup(txn, sg);
            await txn.commit();

            return Promise.all(players.map(async p => {
                // Compare latest elo with thresholds for new salary (and
                // rankup/down)
                // This elo needs to be the *salary* ELO.
                const txnp = this.crud.getTransaction();
                const elo = await this.dbService.getSalaryEloByPlayerId(txnp, p["Player.id"] as number);
                const sal = this.getSalaryByEloAndSkillGroup(elo, sg);

                let deltaP: SalaryPayloadItem;

                if (alsoDoRankouts) {
                    // - Single payload: { [playerId, newSalary, sgDelta
                    //   (-1/0/+1), degreeOfStiffness]}
                    deltaP = {
                        playerId: p["Player.id"] as number,
                        ...(await this.checkRankouts(p["Player.id"] as number, sal, elo, sg)),
                    };
                } else {
                    deltaP = {
                        playerId: p["Player.id"] as number,
                        newSalary: sal,
                    };
                }

                // Adjust salary and skill group in DB
                // ONLY change skill group if it is a forced rankout, otherwise
                // if soft, then don't make the change already
                await this.dbService.setSalaryAndModifySkillGroup(
                    txnp,
                    deltaP.playerId,
                    deltaP.newSalary,
                    deltaP.rankout && deltaP.rankout?.degreeOfStiffness === DegreeOfStiffness.HARD ? deltaP.rankout.skillGroupChange === SkillGroupDelta.UP ? 1 : -1 : undefined,
                );

                await txnp.commit();

                return deltaP;
            }));
        }));
        // Return a big fat payload with deltas
        this.logger.verbose(`Returning salary payload: ${JSON.stringify(payload)}`);
        return payload;
    }

    getSalaryByEloAndSkillGroup(elo: number, skillGroup: SkillGroups): number {
        this.logger.verbose(`Looking up salary in skillGroup ${skillGroup} with ${elo}.`);
        const eloMins = salaryLookup[skillGroup];

        if (eloMins) {
            for (const e of eloMins) {
                const min = e[0];
                const salary = e[1];
                if (elo >= min) {
                    return salary;
                }
            }
        }

        throw new Error(`Unable to find matching salary for elo ${elo} in skill group ${skillGroup}`);
    }

    async checkRankouts(pid: number, sal: number, elo: number, skillGroup: SkillGroups): Promise<Omit<SalaryPayloadItem, "playerId">> {
        const txn = this.crud.getTransaction();

        if (elo > skillGroupUpThresholds[skillGroup]) {
            // Cannot go up anymore
            if (skillGroup === SkillGroups.PREMIER) return {newSalary: sal};

            const newElo = newElosForRankouts[skillGroup - 1 as SkillGroups][0];
            const newSal = this.getSalaryByEloAndSkillGroup(newElo, skillGroup - 1);

            await this.dbService.startNewEloChainByID(txn, pid, newElo);
            
            return {
                newSalary: newSal,
                rankout: {
                    skillGroupChange: SkillGroupDelta.UP,
                    degreeOfStiffness: DegreeOfStiffness.HARD,
                    salary: newSal,
                },
            };
        }

        if (elo < skillGroupDownThresholds[skillGroup]) {
            // Cannot go down anymore (don't make a sg of -1)
            if (skillGroup === SkillGroups.FOUNDATION) return {newSalary: sal};

            const newElo = newElosForRankouts[skillGroup + 1 as SkillGroups][1];
            const newSal = this.getSalaryByEloAndSkillGroup(newElo, skillGroup + 1);
            
            await this.dbService.startNewEloChainByID(txn, pid, newElo);
            
            return {
                newSalary: newSal,
                rankout: {
                    skillGroupChange: SkillGroupDelta.DOWN,
                    degreeOfStiffness: DegreeOfStiffness.HARD,
                    salary: newSal,
                },
            };
        }

        if (elo < skillGroupSoftDownThresholds[skillGroup]) {
            // Cannot go down anymore (don't make a sg of -1)
            if (skillGroup === SkillGroups.FOUNDATION) return {newSalary: sal};

            const newElo = newElosForRankouts[skillGroup + 1 as SkillGroups][1];
            const newSal = this.getSalaryByEloAndSkillGroup(newElo, skillGroup + 1);

            return {
                newSalary: sal,
                rankout: {
                    skillGroupChange: SkillGroupDelta.DOWN,
                    degreeOfStiffness: DegreeOfStiffness.SOFT,
                    salary: newSal,
                },
            };
        }

        await txn.commit();
        return {newSalary: sal};
    }

    async recalcNCPs(roundIds: number[], isNcp: boolean): Promise<void> {
        const r = Math.floor(Math.random() * 10000);
        this.logger.verbose(`Finding connected rounds...`);

        const txn = this.crud.getTransaction();
        const connectedRoundIds = await this.dbService.getConnectedRounds(txn, roundIds);
        this.logger.verbose(`Found ${connectedRoundIds.length} connected rounds...`);

        if (isNcp) {
            // Do the actual NCP: set Elo from these rounds to their previous values.
            for (const roundId of roundIds) {
                // Set elo connected to this roundId to their previous node elo,
                // removing any affect on elo from this round
                const roundAndEloData = await this.dbService.getRoundWithEloData(txn, roundId);

                for (const ed of roundAndEloData.elodata) {
                    if (!ed["EloDatum.previous"]) throw new Error(`Error setting roundId=${roundId} to NCP because related EloData with id=${ed.uid} has no previous node.`);
                    await this.dbService.setEloByUid(txn, ed.uid, ed["EloDatum.previous"]["EloDatum.elo"] as number);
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
            const roundMetadata = await this.dbService.getRoundMetadataById(txn, rId);
            const gs: MatchSummary = {
                id: roundMetadata.id,
                orangeWon: roundMetadata.orangeWon,
                scoreOrange: roundMetadata.scoreOrange,
                scoreBlue: roundMetadata.scoreBlue,
                blue: roundMetadata.blue,
                orange: roundMetadata.orange,
            };

            const roundEloData = await this.dbService.getRoundWithEloData(txn, rId);

            // Next, call calcNewElosForRound to, well, get the new elos for
            // this round for each player
            const newElos = await this.calcNewElosForRound(gs, roundMetadata.gameMode, roundMetadata.isScrim, txn);
            const allPlayers = [...gs.orange.map(p => p.id), ...gs.blue.map(p => p.id)];

            const edUids: string[] = [];
            for (const player of allPlayers) {
                for (const ed of roundEloData.elodata) {
                    if (ed.player.pid === player) {
                        edUids.push(ed.uid);
                    }
                }
            }

            let i: number;
            for (i = 0;i < edUids.length;i++) {
                const txni = this.crud.getTransaction();
                await this.dbService.setEloByUid(txni, edUids[i], newElos[i]);
                await txni.commit();
            }

        }

        await txn.commit();
        this.logger.verbose(`${r} End recalcNcps`);
    }

    async addPlayers(input: NewPlayer[]): Promise<void> {
        this.logger.verbose("Adding new players to ELODB.");

        for (const p of input) {
            // Check for current input in database

            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            const txn = this.crud.getTransaction();
            const currentPlayer = await this.dbService.getPlayerById(txn, p.id) as {"Player.id": number;} | undefined;

            if (!currentPlayer?.["Player.id"]) {
                // If they don't exist, create them first
                await this.dbService.createNewPlayer(txn, p.id, p.name, p.salary, p.skillGroup, p.elo);
            }

            // Finally, add an ED for the newest elo value we have.
            await this.dbService.setEloByPlayerId(txn, p.id, p.elo);
            await txn.commit();
        }
    }

    async addPlayerBySalary(player: NewPlayerBySalary): Promise<void> {
        this.logger.verbose(`Adding new player by salary playerId=${player.id} salary=${player.salary}`);

        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const txn = this.crud.getTransaction();
        const eloPlayer = await this.dbService.getPlayerById(txn, player.id) as {"Player.id": number;} | undefined;
        if (eloPlayer) return;

        const elo = salaryToElo[player.salary as keyof typeof salaryToElo];
        await this.dbService.createNewPlayer(txn, player.id, player.name, player.salary, player.skillGroup, elo);
        await this.dbService.setEloByPlayerId(txn, player.id, elo);
        await txn.commit();

        this.logger.verbose(`Added new player by salary playerId=${player.id} salary=${player.salary} elo=${elo}`);
    }

    async changeSkillGroup(input: ManualSkillGroupChange): Promise<void> {
        const newElo = salaryToElo[input.salary] as number;

        const txn = this.crud.getTransaction();
        await this.dbService.setSalaryAndSkillGroup(txn, input.id, input.salary, input.skillGroup);
        await this.dbService.startNewEloChainByID(txn, input.id, newElo);
        await txn.commit();
    }
}
