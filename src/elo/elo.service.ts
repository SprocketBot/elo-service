import {
    Injectable, Logger,
} from "@nestjs/common";
import type {Txn} from "dgraph-js";
import {meanBy, sumBy} from "lodash";

import {AnalyticsEndpoint, AnalyticsService} from "../analytics";
import {CrudService} from "../database/crud/crud.service";
import {DatabaseService} from "../database/database.service";
import type {
    CalculateEloForMatchInput,
    ManualEloChange,
    ManualSkillGroupChange,
    MatchSummary,
    NewPlayer,
    NewPlayerBySalary,
    PlayerSummary,
    SalaryPayloadItem,
    TeamColor,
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
    skillGroupNames,
    skillGroupSalaryCaps,
    skillGroupSoftDownThresholds,
    skillGroupUpThresholds,
} from "./elo.thresholds";
import type {EloInput} from "./elo.types";
import {NUM_SKILL_GROUPS, SkillGroups} from "./elo.types";

interface EloPlayerData { playerId: number; elo: number; mvpr: number; }

@Injectable()
export class EloService {
    private readonly logger = new Logger(EloService.name);

    constructor(
        private readonly dbService: DatabaseService,
        private readonly crud: CrudService,
        private readonly analyticsService: AnalyticsService,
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
        const orangeData: EloPlayerData[] = [];
        const blueData: EloPlayerData[] = [];

        for (const player of gs.orange) {
            orangeData.push({
                playerId: player.id,
                elo: await this.dbService.getEloByPlayerId(txn, player.id),
                mvpr: player.mvpr,
            });
        }

        for (const player of gs.blue) {
            blueData.push({
                playerId: player.id,
                elo: await this.dbService.getEloByPlayerId(txn, player.id),
                mvpr: player.mvpr,
            });
        }

        const avgOrangeElo = meanBy(orangeData, o => o.elo);
        const avgBlueElo = meanBy(blueData, o => o.elo);

        const orangeMvpr = sumBy(orangeData, o => o.mvpr);
        const blueMvpr = sumBy(blueData, o => o.mvpr);

        const orangeWinProb = this.probabilityOfWin(avgOrangeElo, avgBlueElo);
        const blueWinProb = this.probabilityOfWin(avgBlueElo, avgOrangeElo);
        const numPlayers = gameMode === GameMode.DOUBLES ? 2 : 3;

        const gd = Math.abs(gs.scoreOrange - gs.scoreBlue);
        const inputs: EloInput[] = [];

        orangeData.forEach(p => {
            inputs.push({
                oldElo: p.elo,
                goalDiff: gd,
                numPlayers: numPlayers,
                mvpr: p.mvpr / orangeMvpr,
                winProb: orangeWinProb,
                isWin: gs.scoreOrange > gs.scoreBlue,
                isScrim: isScrim,
            });
        });
        blueData.forEach(p => {
            inputs.push({
                oldElo: p.elo,
                goalDiff: gd,
                numPlayers: numPlayers,
                mvpr: p.mvpr / blueMvpr,
                winProb: blueWinProb,
                isWin: gs.scoreOrange < gs.scoreBlue,
                isScrim: isScrim,
            });
        });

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

            const edUID = await this.dbService.setEloByPlayerId(txn, allPlayers[i], newElos[i], new Date(gs.playedAt));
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

        this.logger.log(`Starting salary processing for ${NUM_SKILL_GROUPS} skill groups. DoRankouts=${alsoDoRankouts}`);

        // Counters for metrics
        let totalPlayers = 0;
        let hardRankoutsProcessed = 0;
        let softRankoutsProcessed = 0;
        let regularUpdates = 0;
        let skippedNoChange = 0;
        let salaryCapViolations = 0;

        const allResults: SalaryPayloadItem[][] = [];
        const failed: string[] = [];

        for (const sg of skillgroups) {
            // Then each player in skill group
            const sgtxn = this.crud.getTransaction();
            const players = await this.dbService.getPlayersInSkillGroup(sgtxn, sg);
            await sgtxn.discard();

            const skillGroupName = skillGroupNames[sg as SkillGroups];
            const salaryCap = skillGroupSalaryCaps[sg as SkillGroups];

            this.logger.log(`Processing skill group ${sg} (${skillGroupName}): ${players.length} players, salary cap ${salaryCap}`);

            const results: SalaryPayloadItem[] = [];

            for (const p of players) {
                try {
                    const txn = this.crud.getTransaction();
                    const playerId = p["Player.id"] as number;
                    const playerName = p["Player.name"] as string;
                    const currentSalary = p["Player.salary"] as number;

                    const elo = await this.dbService.getSalaryEloByPlayerId(txn, playerId);
                    const sal = this.getSalaryByEloAndSkillGroup(elo, sg);

                    totalPlayers++;

                    this.logger.debug(
                        `Player ${playerId} (${playerName}): ` +
                        `Current: salary=${currentSalary}, skillGroup=${skillGroupName} (cap=${salaryCap}), ` +
                        `New: elo=${elo.toFixed(2)}, salary=${sal}`
                    );

                    let deltaP: SalaryPayloadItem;

                    if (alsoDoRankouts) {
                        const rankout = await this.checkRankouts(playerId, sal, elo, sg, txn, playerName, skillGroupName);

                        deltaP = {
                            playerId,
                            ...rankout,
                        };

                        // Track rankout types
                        if (rankout.rankout) {
                            if (rankout.rankout.degreeOfStiffness === DegreeOfStiffness.HARD) {
                                hardRankoutsProcessed++;
                            } else if (rankout.rankout.degreeOfStiffness === DegreeOfStiffness.SOFT) {
                                softRankoutsProcessed++;
                            }
                        } else {
                            regularUpdates++;
                        }

                        // CRITICAL: Check for salary cap violations without rankout
                        if (!rankout.rankout && rankout.newSalary > salaryCap) {
                            salaryCapViolations++;
                            this.logger.warn(
                                `SALARY CAP VIOLATION: Player ${playerId} (${playerName}): ` +
                                `NEW SALARY ${rankout.newSalary} EXCEEDS SKILL GROUP CAP ${salaryCap} ` +
                                `for ${skillGroupName} BUT NO RANKOUT PROVIDED! ELO=${elo.toFixed(2)}`
                            );
                        }
                    } else {
                        deltaP = {
                            playerId,
                            newSalary: sal,
                        };
                        regularUpdates++;

                        // Check for violations even without rankouts enabled
                        if (sal > salaryCap) {
                            salaryCapViolations++;
                            this.logger.warn(
                                `SALARY CAP VIOLATION (rankouts disabled): Player ${playerId} (${playerName}): ` +
                                `NEW SALARY ${sal} EXCEEDS CAP ${salaryCap} for ${skillGroupName}`
                            );
                        }
                    }

                    // Track no-change skips
                    if (deltaP.newSalary === currentSalary && !deltaP.rankout) {
                        skippedNoChange++;
                    }

                    // Adjust salary and skill group in DB
                    await this.dbService.setSalaryAndModifySkillGroup(
                        txn,
                        deltaP.playerId,
                        deltaP.newSalary,
                        deltaP.rankout && deltaP.rankout?.degreeOfStiffness === DegreeOfStiffness.HARD ? deltaP.rankout.skillGroupChange === SkillGroupDelta.UP ? -1 : 1 : undefined,
                    );

                    await txn.commit();
                    results.push(deltaP);
                } catch (e) {
                    failed.push(`Player ${p["Player.id"]} (${p["Player.name"]}) failed: ${(e as Error).message}`);
                    this.logger.error(`Player ${p["Player.id"]} processing failed: ${(e as Error).message}`);
                }
            }

            allResults.push(results);
            this.logger.log(`Completed skill group ${sg} (${skillGroupName}): ${results.length} players processed`);
        }

        if (failed.length > 0) {
            this.logger.error(`Failed to process ${failed.length} players:\n${failed.join("\n")}`);
        }

        this.logger.log(
            `Salary processing completed: ${totalPlayers} total players, ` +
            `${hardRankoutsProcessed} hard rankouts, ${softRankoutsProcessed} soft rankouts, ` +
            `${regularUpdates} regular updates, ${skippedNoChange} no changes, ` +
            `${salaryCapViolations} SALARY CAP VIOLATIONS`
        );

        // Emit processing metrics
        void this.analyticsService.send(AnalyticsEndpoint.Analytics, {
            name: "salary_calculation_processing",
            ints: [
                ["total_players", totalPlayers],
                ["hard_rankouts", hardRankoutsProcessed],
                ["soft_rankouts", softRankoutsProcessed],
                ["regular_updates", regularUpdates],
                ["skipped_no_change", skippedNoChange],
                ["salary_cap_violations", salaryCapViolations],
                ["failed_count", failed.length],
            ],
        });

        return allResults;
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

    async checkRankouts(
        pid: number,
        sal: number,
        elo: number,
        skillGroup: SkillGroups,
        txn: Txn,
        playerName?: string,
        skillGroupName?: string,
    ): Promise<Omit<SalaryPayloadItem, "playerId">> {
        const upThreshold = skillGroupUpThresholds[skillGroup];
        const hardDownThreshold = skillGroupDownThresholds[skillGroup];
        const softDownThreshold = skillGroupSoftDownThresholds[skillGroup];

        this.logger.debug(
            `Checking rankouts for player ${pid}${playerName ? ` (${playerName})` : ""}: ` +
            `elo=${elo.toFixed(2)}, salary=${sal}, skillGroup=${skillGroupName || skillGroup} ` +
            `(upThreshold=${upThreshold}, hardDown=${hardDownThreshold}, softDown=${softDownThreshold})`
        );

        // HARD RANKUP
        if (elo > upThreshold) {
            // Cannot go up anymore
            if (skillGroup === SkillGroups.PREMIER) {
                this.logger.debug(`Player ${pid}: Already at PREMIER, cannot rank up further. No rankout.`);
                return {newSalary: sal};
            }

            const targetSkillGroup = skillGroup - 1 as SkillGroups;
            const targetSkillGroupName = skillGroupNames[targetSkillGroup];
            const newElo = newElosForRankouts[targetSkillGroup][0];
            const newSal = this.getSalaryByEloAndSkillGroup(newElo, targetSkillGroup);

            await this.dbService.startNewEloChainByID(txn, pid, newElo);

            this.logger.log(
                `Player ${pid}${playerName ? ` (${playerName})` : ""}: HARD RANKUP from ${skillGroupName || skillGroup} to ${targetSkillGroupName}. ` +
                `ELO ${elo.toFixed(2)} > threshold ${upThreshold}. New ELO=${newElo}, new salary=${newSal}`
            );

            return {
                newSalary: newSal,
                rankout: {
                    skillGroupChange: SkillGroupDelta.UP,
                    degreeOfStiffness: DegreeOfStiffness.HARD,
                    salary: newSal,
                },
            };
        }

        // HARD RANKDOWN
        if (elo < hardDownThreshold) {
            // Cannot go down anymore (don't make a sg of -1)
            if (skillGroup === SkillGroups.FOUNDATION) {
                this.logger.debug(`Player ${pid}: Already at FOUNDATION, cannot rank down further. No rankout.`);
                return {newSalary: sal};
            }

            const targetSkillGroup = skillGroup + 1 as SkillGroups;
            const targetSkillGroupName = skillGroupNames[targetSkillGroup];
            const newElo = newElosForRankouts[targetSkillGroup][1];
            const newSal = this.getSalaryByEloAndSkillGroup(newElo, targetSkillGroup);

            await this.dbService.startNewEloChainByID(txn, pid, newElo);

            this.logger.log(
                `Player ${pid}${playerName ? ` (${playerName})` : ""}: HARD RANKDOWN from ${skillGroupName || skillGroup} to ${targetSkillGroupName}. ` +
                `ELO ${elo.toFixed(2)} < threshold ${hardDownThreshold}. New ELO=${newElo}, new salary=${newSal}`
            );

            return {
                newSalary: newSal,
                rankout: {
                    skillGroupChange: SkillGroupDelta.DOWN,
                    degreeOfStiffness: DegreeOfStiffness.HARD,
                    salary: newSal,
                },
            };
        }

        // SOFT RANKDOWN
        if (elo < softDownThreshold) {
            // Cannot go down anymore (don't make a sg of -1)
            if (skillGroup === SkillGroups.FOUNDATION) {
                this.logger.debug(`Player ${pid}: At FOUNDATION with low ELO, but cannot rank down. No rankout.`);
                return {newSalary: sal};
            }

            const targetSkillGroup = skillGroup + 1 as SkillGroups;
            const targetSkillGroupName = skillGroupNames[targetSkillGroup];
            const newElo = newElosForRankouts[targetSkillGroup][1];
            const newSal = this.getSalaryByEloAndSkillGroup(newElo, targetSkillGroup);

            this.logger.log(
                `Player ${pid}${playerName ? ` (${playerName})` : ""}: SOFT RANKDOWN offered from ${skillGroupName || skillGroup} to ${targetSkillGroupName}. ` +
                `ELO ${elo.toFixed(2)} < threshold ${softDownThreshold}. Player stays in ${skillGroupName || skillGroup} with salary=${sal}. ` +
                `If accepted, will move to ${targetSkillGroupName} with ELO=${newElo}, salary=${newSal}`
            );

            return {
                newSalary: sal,
                rankout: {
                    skillGroupChange: SkillGroupDelta.DOWN,
                    degreeOfStiffness: DegreeOfStiffness.SOFT,
                    salary: newSal,
                },
            };
        }

        // NO RANKOUT
        this.logger.debug(`Player ${pid}: No rankout needed. Staying in ${skillGroupName || skillGroup} with new salary=${sal}`);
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

                for (const ed of roundAndEloData["Round.elodata"]) {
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

            // Transform the player summaries from DGraph's horrid format to
            // something we can easily process for later consumption.
            const orange = this.transformPlayerSummaries(roundMetadata["Round.orange"]);
            const blue = this.transformPlayerSummaries(roundMetadata["Round.blue"]);

            // Build the MatchSummary object for consumption by calcNewElos
            const gs: MatchSummary = {
                id: roundMetadata["Round.id"],
                playedAt: roundMetadata["Round.timestamp"],
                orangeWon: roundMetadata["Round.orangeWon"],
                scoreOrange: roundMetadata["Round.scoreOrange"],
                scoreBlue: roundMetadata["Round.scoreBlue"],
                blue: blue,
                orange: orange,
            };

            // Find the current eloData for this round, since we have to recalc it
            const roundEloData = await this.dbService.getRoundWithEloData(txn, rId);

            // Next, call calcNewElosForRound to, well, get the new elos for
            // this round for each player
            const newElos = await this.calcNewElosForRound(gs, roundMetadata["Round.gameMode"], roundMetadata["Round.isScrim"], txn);
            const allPlayers = [...gs.orange.map(p => p["PlayerStats.id"]), ...gs.blue.map(p => p["PlayerStats.id"])];

            // Sloppiest O(n^2) matching algo you ever saw, but N < 6 so meh
            // Match EloDatum objects from the DB with player ids in the round
            const edUids: string[] = [];
            for (const player of allPlayers) {
                for (const ed of roundEloData["Round.elodata"]) {
                    if (ed["EloDatum.player"]["Player.id"] === player) {
                        edUids.push(ed.uid);
                    }
                }
            }

            // Finally, now that we have the data recalculated and matched to
            // player ids, write the new elo values for these datums back to the
            // DB.
            let i: number;
            for (i = 0;i < edUids.length;i++) {
                await this.dbService.setEloByUid(txn, edUids[i], newElos[i]);
            }

        }

        await txn.commit();
        this.logger.verbose(`${r} End recalcNcps`);
    }

    transformPlayerSummaries(input: any): PlayerSummary[] {
        const orange: PlayerSummary[] = [];
        for (const op of input) {
            const ps: PlayerSummary = {
                id: op["Player.id"],
                name: op["Player.name"],
                team: op["PlayerStats.team"] as TeamColor,
                mvpr: op["PlayerStats.mvpr"],
            };

            orange.push(ps);
        }

        return orange;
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
    
    async changeEloAndSalary(input: ManualEloChange): Promise<void> {
        const txn = this.crud.getTransaction();
        await this.dbService.setSalaryAndModifySkillGroup(txn, input.id, input.salary);
        await this.dbService.startNewEloChainByID(txn, input.id, input.elo);
        await txn.commit();
    }
}
