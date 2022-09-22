/* eslint @typescript-eslint/no-unsafe-return: 0 */
/* eslint @typescript-eslint/no-unsafe-assignment: 0 */
/* eslint @typescript-eslint/no-unsafe-call: 0 */
/* eslint  @typescript-eslint/no-explicit-any: 0 */
import {Injectable, Logger} from "@nestjs/common";
import type {
    DgraphClient, DgraphClientStub, Txn,
} from "dgraph-js";
import dgraph from "dgraph-js";

import type {
    Player,
    Round,
    SkillGroups,
} from "../elo/elo.types";
import type {
    CalculateEloForMatchInput,
    MatchSummary,
    RoundMetadata,
} from "../elo-connector";
import {
    GameMode,
    TeamColor,
} from "../elo-connector";
import {CrudService} from "./crud/crud.service";
@Injectable()
export class OldDatabaseService {
    private readonly logger = new Logger(OldDatabaseService.name);

    private clientStub: DgraphClientStub;

    private client: DgraphClient;

    async getEloByPlayerId(id: number): Promise<number> {
        const txn = this.client.newTxn();
        try {
            this.logger.verbose(`Getting elo for player ${id}`);
            const query = `{
                                find_player(func: eq(Player.id, ${id})) {
                                    Player.id
                                    Player.name
                                    Player.elo
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            this.logger.verbose(`Getting elo for player ${id}: ${result.getJson().find_player[0]["Player.elo"]}.`);
            return result.getJson().find_player[0]["Player.elo"] as number;
        } catch (e) {
            this.logger.log("getEloByPlayerId unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }

        throw new Error("End of Function Unexpected");
    }

    /* eslint-disable @typescript-eslint/no-unsafe-return */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getPlayerById(id: number): Promise<any> {
        // TODO: Refactor these methods to put boilerplate in its own wrapper method.
        const txn = this.client.newTxn();
        try {
            const query = `{
                                find_player(func: eq(Player.id, ${id})) {
                                    uid
                                    Player.id
                                    Player.name
                                    Player.elo
                                    Player.skillGroup
                                    Player.salary
                                    Player.elodata {
                                        uid
                                        EloDatum.elo
                                        EloDatum.next
                                        EloDatum.previous
                                    }
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson().find_player[0];
        } catch (e) {
            this.logger.log("getPlayerById unsuccessful");
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return */

    /* eslint-disable @typescript-eslint/no-unsafe-return */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getEloDatumByTimestamp(ts: Date): Promise<any> {
        // TODO: Refactor these methods to put boilerplate in its own wrapper method.
        const txn = this.client.newTxn();
        try {
            const query = `{
                                find_elo(func: eq(timestamp, ${ts})) {
                                    uid
                                    EloDatum.elo
                                    EloDatum.next {
                                        uid
                                        EloDatum.elo
                                    }
                                    EloDatum.previous {
                                        uid
                                        EloDatum.elo
                                    }
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson().find_elo[0];
        } catch (e) {
            this.logger.log("getEloDatumByTimestamp unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return */

    /* eslint-disable @typescript-eslint/no-unsafe-return */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getEloDatumByUid(uid: string): Promise<any> {
        // TODO: Refactor these methods to put boilerplate in its own wrapper
        // method.
        this.logger.verbose(`Getting EloDatum ${uid}`);
        const txn = this.client.newTxn();
        try {
            const query = `{
                                find_elo(func: uid("${uid}")) {
                                    uid
                                    EloDatum.elo
                                    EloDatum.timestamp
                                    EloDatum.player
                                    EloDatum.next {
                                        uid
                                        EloDatum.elo
                                    }
                                    EloDatum.previous {
                                        uid
                                        EloDatum.elo
                                    }
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson(); // Refactor to extract from the array of results *here* instead of at point of call
        } catch (e) {
            this.logger.log("getEloDatumByUid unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return */

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async getPlayersInSkillGroup(sg: SkillGroups): Promise<Player[]> {
        this.logger.verbose(`Getting all players in skill group ${sg}`);

        try {
            const queryString = `{
              query(func: eq(Player.skillGroup, ${sg})) {
                Player.id
                Player.name
                Player.elo
              }}
            `;
            const txn = this.client.newTxn();
            const queryResult = (await txn.query(queryString)).getJson();
            await txn.commit();
            return queryResult.query;
        } catch (e) {
            this.logger.log("getPlayersInSkillGroup: Could not get players in skill group.");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async setSalaryAndModifySkillGroup(playerId: number, newSalary: number, skillGroupDelta?: number): Promise<void> {
        this.logger.verbose(`Saving player ${playerId} with new salary ${newSalary}, skill group change ${skillGroupDelta}`);

        try {
            const player = await this.getPlayerById(playerId);

            const mus: dgraph.Mutation[] = [];

            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${player.uid}> <Player.salary> "${newSalary}" .`);
            mus.push(mu);

            if (skillGroupDelta) {
                const newSkillGroup = player["Player.skillGroup"] as number + skillGroupDelta;
                const mu2 = new dgraph.Mutation();
                mu2.setSetNquads(`<${player.uid}> <Player.skillGroup> "${newSkillGroup}" .`);
                mus.push(mu2);
            }

            const req = new dgraph.Request();
            req.setMutationsList(mus);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);
        } catch (e) {
            this.logger.log("setSalaryAndModifySkillGroup: Could not modify skill group and set salary for player.");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async setSalaryAndSkillGroup(playerId: number, newSalary: number, skillGroup: SkillGroups): Promise<void> {
        this.logger.verbose(`Saving player ${playerId} with new salary ${newSalary}, skill group ${skillGroup}`);

        try {
            const player = await this.getPlayerById(playerId);

            const mus: dgraph.Mutation[] = [];

            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${player.uid}> <Player.salary> "${newSalary}" .`);
            mus.push(mu);

            const mu2 = new dgraph.Mutation();
            mu2.setSetNquads(`<${player.uid}> <Player.skillGroup> "${skillGroup as number}" .`);
            mus.push(mu2);

            const req = new dgraph.Request();
            req.setMutationsList(mus);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);
        } catch (e) {
            this.logger.log("setSalaryAndSkillGroup: Could not set skill group and salary for player.");
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */
    async getSalaryEloByPlayerId(id: number): Promise<number> {
        this.logger.verbose(`Getting salary Elo for player ${id}`);

        try {
            const queryString = `{
              find_salaryElo(func: eq(Player.id, ${id})) {
                uid
                Player.id
                Player.name
                Player.elo
                Player.elodata {
                  uid
                  EloDatum.timestamp
                  EloDatum.elo
                  EloDatum.invalidated
                }
              }}
            `;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_salaryElo[0];

            const twoWeeksAgo: Date = new Date();
            twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
            const lastTwoWeeksElo = result["Player.elodata"].filter(e => {
                const eloDate = new Date(e["EloDatum.timestamp"] as string);
                return eloDate > twoWeeksAgo;
            }).filter(e => !e["EloDatum.invalidated"])
                .map(e => e["EloDatum.elo"] as number) as number[];

            const minElo = Math.min(...lastTwoWeeksElo);
            const maxElo = Math.max(...lastTwoWeeksElo);
            const nowElo = result["Player.elo"] as number;

            return (minElo + maxElo + nowElo) / 3.0;

        } catch (e) {
            this.logger.log(`getSalaryEloByPlayerId: Could not get salary elo for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */

    /* eslint-disable @typescript-eslint/no-unsafe-assignment */
    async getRoundWithEloData(roundId: number): Promise<Round> {
        this.logger.verbose(`Getting EloData for round ${roundId}`);

        try {
            const queryString = `{
              find_elodata(func: eq(Round.id, ${roundId})) {
                uid
                Round.rid
                Round.elodata {
                  uid
                  EloDatum.next {
                    uid
                  }
                }
              }}
            `;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_elodata[0];

            this.logger.verbose(`First query received ${JSON.stringify(result)}`);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const newEDs: any[] = [];
            for (const eduid of result["Round.elodata"]) {
                const ed = (await this.getEloDatumByUid(eduid.uid as string)).find_elo[0];
                newEDs.push(ed);
            }

            result.elodata = newEDs;

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result as Round;
        } catch (e) {
            this.logger.log(`getRoundWithEloData: Could not get elo data for round ${roundId}`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-assignment */

    async getRoundFromEloData(uid: string): Promise<Round> {
        this.logger.verbose(`Getting round for EloData ${uid}`);

        try {
            const queryString = `{
              find_round(func: uid(${uid})) {
                uid
                EloDatum.round {
                  uid
                  Round.id
                }
              }}
            `;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_round[0];

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result["EloDatum.round"] as Round;
        } catch (e) {
            this.logger.log(`getRoundFromEloData: Could not get round for elo data ${uid}`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    async getRoundMetadataById(roundId: number): Promise<RoundMetadata> {
        this.logger.verbose(`Getting Metadata for round ${roundId}`);

        try {
            const queryString = `{
              find_roundMetadata(func: eq(Round.id, ${roundId})) {
                uid
                Round.id
                Round.orangeWon
                Round.scoreOrange
                Round.scoreBlue
                Round.blue {
                    PlayerStats.id
                    PlayerStats.player
                    PlayerStats.team
                    PlayerStats.mvpr
                }
                Round.orange {
                    PlayerStats.id
                    PlayerStats.player
                    PlayerStats.team
                    PlayerStats.mvpr
                }
                Round.gameMode
                Round.isScrim
              }}
            `;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_roundMetadata[0] as RoundMetadata;

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result;
        } catch (e) {
            this.logger.log(`getRoundMetadataById: Could not get metadata for round ${roundId}`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    async getConnectedRounds(roundIds: number[]): Promise<number[]> {
        const connectedSet = new Set<number>();

        const recurse = async (rId: number): Promise<void> => {
            if (connectedSet.has(rId)) return;
            connectedSet.add(rId);

            // get the next nodes of this round
            // first, get this round from the DB along with its elo data
            const thisRound = await this.getRoundWithEloData(rId);

            // for each elodata->next, get *that* round ID
            for (const ed of thisRound["Round.elodata"]) {
                this.logger.verbose(`${JSON.stringify(ed)}`);
                const nextUid = ed["EloDatum.next"]?.uid as string | undefined;
                if (nextUid) {
                    const next = await this.getRoundFromEloData(nextUid);

                    // then recurse
                    await recurse(next["Round.id"] as number);
                }
            }

        };

        for (const roundId of roundIds) {
            await recurse(roundId);
        }

        // Don't include given roundIds in connected set
        for (const roundId of roundIds) {
            connectedSet.delete(roundId);
        }

        return Array.from(connectedSet).sort((r1, r2) => r1 - r2);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getAllPlayers(): Promise<any> {
        this.logger.verbose(`Getting all players`);

        try {
            const queryString = `{
                data(func: has(Player.id)) {
                    uid
                    Player.name
                    Player.id
                    Player.skillGroup
                    Player.elo
                  }
            }`;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            return (await this.client.newTxn().doRequest(req)).getJson().data;
        } catch (e) {
            this.logger.error(`Failed getting all players`);
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getAllEloData(): Promise<any> {
        this.logger.verbose(`Getting all players`);

        try {
            const queryString = `{
                data(func: has(EloDatum.player)) {
                    uid
                    EloDatum.timestamp
                    EloDatum.elo
                    EloDatum.invalidated
                    EloDatum.player {
                      uid
                      Player.id
                    }
                  }
            }`;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment
            const data = (await this.client.newTxn().doRequest(req)).getJson().data as Array<{
                uid: string;
                "EloDatum.timestamp": string;
                "EloDatum.elo": number;
                "EloDatum.invalidated"?: boolean;
                "EloDatum.player": {uid: string; "Player.id": number;};
            }>;
            return data.map(d => ({
                uid: d.uid,
                timestamp: d["EloDatum.timestamp"],
                elo: d["EloDatum.elo"],
                invalidated: d["EloDatum.invalidated"] ?? false,
                playerUid: d["EloDatum.player"].uid,
                playerId: d["EloDatum.player"]["Player.id"],
            }));
        } catch (e) {
            this.logger.error(`Failed getting all players`);
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getAllRounds(): Promise<any> {
        this.logger.verbose(`Getting all rounds`);

        try {
            const queryString = `{
                data(func: has(Round.id)) {
                    uid
                    Round.id
                    Round.orangeWon
                    Round.gameMode
                    Round.isScrim
                    Round.timestamp
                    Round.scoreOrange
                    Round.scoreBlue
                  }
            }`;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            return (await this.client.newTxn().doRequest(req)).getJson().data;
        } catch (e) {
            this.logger.error(`Failed getting all rounds`);
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getRoundElo(): Promise<any> {
        this.logger.verbose(`Getting all round elo`);

        try {
            const queryString = `{
                data(func: has(Round.id)) {
                    uid
                    Round.id
                    Round.elodata {
                      uid
                      EloDatum.timestamp
                      EloDatum.elo
                      EloDatum.invalidated
                      EloDatum.player {
                        uid
                        Player.id
                      }
                  }
                }
            }`;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            const data = (await this.client.newTxn().doRequest(req)).getJson().data as Array<{
                uid: string;
                "Round.id": number;
                "Round.elodata": Array<{
                    uid: string;
                    "EloDatum.timestamp": string;
                    "EloDatum.elo": number;
                    "EloDatum.invalidated"?: boolean;
                    "EloDatum.player": {uid: string; "Player.id": number;};
                }>;
            }>;
            return data.flatMap(d => d["Round.elodata"].flatMap(elo => ({
                roundUid: d.uid,
                roundId: d["Round.id"],
                eloUid: elo.uid,
                timestamp: elo["EloDatum.timestamp"],
                elo: elo["EloDatum.elo"],
                invalidated: elo["EloDatum.invalidated"] ?? false,
                playerUid: elo["EloDatum.player"].uid,
                playerId: elo["EloDatum.player"]["Player.id"],
            })));
        } catch (e) {
            this.logger.error(`Failed getting all round elo`);
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    async saveRoundWithEloDatum(gameStats: MatchSummary, uids: string[], gameMode: GameMode, isScrim: boolean): Promise<string> {
        this.logger.verbose(`Saving round stats for round ${gameStats.id}`);

        try {
            const uidsJsonObject = uids.map(uid => ({uid: uid}));
            const orangeJsonObject = gameStats.orange;
            const blueJsonObject = gameStats.blue;
            this.logger.verbose(`Resulting JSON objects: ${JSON.stringify(uidsJsonObject)}, ${JSON.stringify(orangeJsonObject)}, ${JSON.stringify(blueJsonObject)}`);
            const roundInput = {
                "Round.id": gameStats.id,
                "Round.timestamp": new Date(),
                "Round.gameMode": gameMode === GameMode.DOUBLES ? 0 : 1,
                "Round.isScrim": isScrim,
                "Round.orangeWon": gameStats.orangeWon,
                "Round.scoreOrange": gameStats.scoreOrange,
                "Round.scoreBlue": gameStats.scoreBlue,
                "Round.elodata": uidsJsonObject,
                "Round.blue": blueJsonObject.map(p => ({
                    ...p,
                    team: p.team === TeamColor.ORANGE ? 0 : 1,
                })),
                "Round.orange": orangeJsonObject.map(p => ({
                    ...p,
                    team: p.team === TeamColor.ORANGE ? 0 : 1,
                })),
            };

            const mu = new dgraph.Mutation();
            mu.setSetJson(roundInput);
            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            const result = await this.client.newTxn().doRequest(req);
            return result.getUidsMap().arr_[0][1] as string;
        } catch (e) {
            this.logger.error(e);
            this.logger.log("saveRoundWithEloDatum: Round save mutation unsuccessful.");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    async saveSeriesWithRounds(seriesStats: CalculateEloForMatchInput, uids: string[]): Promise<string> {
        this.logger.verbose(`Saving series ${seriesStats.id}`);

        try {
            const seriesInput = {
                "Series.id": seriesStats.id,
                "Series.timestamp": new Date(),
                "Series.numrounds": uids.length,
                "Series.rounds": uids.map(uid => ({uid: uid})),
            };

            const mu = new dgraph.Mutation();
            mu.setSetJson(seriesInput);
            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            const result = await this.client.newTxn().doRequest(req);
            return result.getUidsMap().arr_[0][1] as string;
        } catch (e) {
            this.logger.log("saveSeriesWithRounds: Saving series unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async createNewPlayer(id: number, name: string, salary: number, skillGroup: number, elo: number): Promise<string> {
        this.logger.verbose(`Creating player ${id}`);

        try {
            // Create the new player object
            const player = {
                "uid": "_:p1",
                "Player.id": id,
                "Player.name": name,
                "Player.elo": elo,
                "Player.skillGroup": skillGroup,
                "Player.salary": salary,
            };

            // Send it to the DB
            const mu = new dgraph.Mutation();
            mu.setSetJson(player);
            const txn = this.client.newTxn();
            const result = await txn.mutate(mu);
            const newPlayer: string = result.getUidsMap().arr_[0][1];
            await txn.commit();

            return newPlayer;
        } catch (e) {
            this.logger.verbose("Creating player unsuccessful.");
            this.logger.verbose(`Attempted to create player ${id}`);
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return,
    @typescript-eslint/no-unsafe-assignment */

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async setEloByPlayerId(id: number, elo: number): Promise<string> {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);

        try {
            // Get the UID of the player we're modifying
            const player = await this.getPlayerById(id);
            const puid: string = player.uid;

            // Check for null elodata in the query
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const elos: any[] = player["Player.elodata"] ?? [];
            // player.elodata = player.elodata ?? [];

            // Create the new elo datum
            const ed = {
                "uid": "_:ed1",
                "EloDatum.timestamp": new Date(),
                "EloDatum.elo": elo,
                "EloDatum.player": {"uid": puid},
            };

            // Send it to the DB
            const mu = new dgraph.Mutation();
            mu.setSetJson(ed);
            const txn = this.client.newTxn();
            const result = await txn.mutate(mu);
            const newElo: string = result.getUidsMap().arr_[0][1];
            await txn.commit();

            // We now use the resulting UID to get the datum we just saved back
            // from the DB
            const eloObject = (await this.getEloDatumByUid(newElo)).find_elo[0];

            if (elos.length) {
                // Now that the datum is saved, add it to the player's ELO history
                // First, find which item in the history list is the latest (it
                // should have no 'next' field)
                let lastDatumIndex = 0;
                while (lastDatumIndex < elos.length) {
                    if (elos[lastDatumIndex]["EloDatum.next"]) {
                        lastDatumIndex += 1;
                    } else {
                        break;
                    }
                }

                // Set that item's next field to the new datum
                player["Player.elodata"][lastDatumIndex].next = eloObject.uid;

                // And set the new datum's previous field to that item
                eloObject["EloDatum.previous"] = {"uid": elos[lastDatumIndex].uid};
            } else {
                player["Player.elodata"] = [eloObject];
            }

            // Finally, push the new datum onto the list
            elos.push(eloObject);

            // Make sure to update the player's elo with the new value
            player["Player.elo"] = eloObject["EloDatum.elo"];

            // Send the new player object back to the DB
            // Note that this also updates the two elo data in question!
            const mu2 = new dgraph.Mutation();
            mu2.setSetJson(player);
            const req = new dgraph.Request();
            req.setMutationsList([mu2]);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);

            this.logger.verbose(`Transaction committed. Player elo change successful`);

            return eloObject.uid;
        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("setEloByPlayerId: Player elo change unsuccessful");
            this.logger.verbose(`Attempted to save ${elo} for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */

    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async startNewEloChainByID(id: number, elo: number): Promise<string> {
        this.logger.verbose(`Starting new EloChain with elo: ${elo} for player ${id}`);

        try {
            // Get the UID of the player we're modifying
            const player = await this.getPlayerById(id);
            const puid: string = player.uid;

            // Create the new elo datum
            const ed = {
                "uid": "_:ed1",
                "EloDatum.timestamp": new Date(),
                "EloDatum.elo": elo,
                "EloDatum.player": {"uid": puid},
            };

            // Send it to the DB
            const mu = new dgraph.Mutation();
            mu.setSetJson(ed);
            const txn = this.client.newTxn();
            const result = await txn.mutate(mu);
            const newEloUid: string = result.getUidsMap().arr_[0][1];
            await txn.commit();

            // We now use the resulting UID to get the datum we just saved back
            // from the DB
            const eloObject = (await this.getEloDatumByUid(newEloUid)).find_elo[0];

            // Break the chain here. Essentially, set player.elodata to
            // empty, then add back *only* this new ED we just created. The old
            // EDs will still have their link to the player (theoretically), so
            // we can still query them.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const elos: any[] = player["Player.elodata"];
            for (const e of elos) {
                await this.invalidateEloByUid(e.uid as string);
            }
            elos.push(eloObject);
            player["Player.elodata"] = elos;

            // Make sure to update the player's elo with the new value
            player["Player.elo"] = eloObject["EloDatum.elo"];

            // Send the new player object back to the DB
            // Note that this also updates the two elo data in question!
            const mu2 = new dgraph.Mutation();
            mu2.setSetJson(player);
            const req = new dgraph.Request();
            req.setMutationsList([mu2]);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);

            this.logger.verbose(`Transaction committed. Player elo chain start successful`);

            return eloObject.uid;
        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("startNewEloChainByID unsuccessful");
            this.logger.verbose(`Attempted to save ${elo} for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        throw new Error("End of Function Unexpected");
    }

    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment */
    async setEloByUid(uid: string, elo: number): Promise<void> {
        this.logger.verbose(`Saving elo ${elo} to elo datum ${uid}`);

        try {
            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${uid}> <EloDatum.elo> "${elo}" .`);

            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);
        } catch (e) {
            this.logger.log(`setEloByUid: Could not set elo for datum ${uid}.`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

    async invalidateEloByUid(uid: string): Promise<void> {
        this.logger.verbose(`Invalidating elo datum ${uid}`);

        try {
            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${uid}> <EloDatum.invalidated> "true" .`);

            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);
        } catch (e) {
            this.logger.log(`invalidateEloByUid: Could not invalidate datum ${uid}.`);
            if (e === dgraph.ERR_ABORTED) {
                this.logger.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }
}

@Injectable()
export class DatabaseService {
    private readonly logger = new Logger(DatabaseService.name);

    constructor(private readonly crud: CrudService) { }

    async getEloByPlayerId(txn: Txn, id: number): Promise<number> {
        try {
            this.logger.verbose(`Getting elo for player ${id}`);
            const query = `{
                                find_player(func: eq(Player.id, ${id})) {
                                    Player.id
                                    Player.name
                                    Player.elo
                                }
                            }`;
            // TODO: Do you need to commit a transaction to get query results?
            const result = await this.crud.query(txn, query);
            this.logger.verbose(`Getting elo for player ${id}: ${result.getJson().find_player[0]["Player.elo"]}.`);
            return result.getJson().find_player[0]["Player.elo"] as number;
        } catch (e) {
            this.logger.error(e);
            this.logger.warn("getEloByPlayerId unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getPlayerById(txn: Txn, id: number): Promise<any> {
        try {
            const query = `{
                                find_player(func: eq(Player.id, ${id})) {
                                    uid
                                    Player.id
                                    Player.name
                                    Player.elo
                                    Player.skillGroup
                                    Player.salary
                                    Player.elodata {
                                        uid
                                        EloDatum.elo
                                        EloDatum.next
                                        EloDatum.previous
                                    }
                                }
                            }`;
            const result = await this.crud.query(txn, query);

            return result.getJson().find_player[0];
        } catch (e) {
            this.logger.log("getPlayerById unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getEloDatumByTimestamp(txn: Txn, ts: Date): Promise<any> {
        try {
            const query = `{
                                find_elo(func: eq(timestamp, ${ts})) {
                                    uid
                                    EloDatum.elo
                                    EloDatum.next {
                                        uid
                                        EloDatum.elo
                                    }
                                    EloDatum.previous {
                                        uid
                                        EloDatum.elo
                                    }
                                }
                            }`;
            const result = await txn.query(query);
            return result.getJson().find_elo[0];
        } catch (e) {
            this.logger.log("getEloDatumByTimestamp unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getEloDatumByUid(txn: Txn, uid: string): Promise<any> {
        this.logger.verbose(`Getting EloDatum ${uid}`);
        try {
            const query = `{
                                find_elo(func: uid("${uid}")) {
                                    uid
                                    EloDatum.elo
                                    EloDatum.timestamp
                                    EloDatum.player
                                    EloDatum.next {
                                        uid
                                        EloDatum.elo
                                    }
                                    EloDatum.previous {
                                        uid
                                        EloDatum.elo
                                    }
                                }
                            }`;
            const result = await txn.query(query);
            return result.getJson(); // Refactor to extract from the array of results *here* instead of at point of call
        } catch (e) {
            this.logger.log("getEloDatumByUid unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getPlayersInSkillGroup(txn: Txn, sg: SkillGroups): Promise<Player[]> {
        this.logger.verbose(`Getting all players in skill group ${sg}`);

        try {
            const queryString = `{
              query(func: eq(Player.skillGroup, ${sg})) {
                Player.id
                Player.name
                Player.elo
              }}
            `;

            const queryResult = (await this.crud.query(txn, queryString)).getJson();
            return queryResult.query;
        } catch (e) {
            this.logger.log("getEloDatumByUid unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async setSalaryAndModifySkillGroup(txn: Txn, playerId: number, newSalary: number, skillGroupDelta?: number | undefined): Promise<void> {
        this.logger.verbose(`Saving player ${playerId} with new salary ${newSalary}, skill group change ${skillGroupDelta}`);

        try {
            const player = await this.getPlayerById(txn, playerId);

            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${player.uid}> <Player.salary> "${newSalary}" .`);
            await this.crud.mutation(txn, mu);

            if (skillGroupDelta) {
                const newSkillGroup = player["Player.skillGroup"] as number + skillGroupDelta;
                const mu2 = new dgraph.Mutation();
                mu2.setSetNquads(`<${player.uid}> <Player.skillGroup> "${newSkillGroup}" .`);
                await this.crud.mutation(txn, mu2);
            }
        } catch (e) {
            this.logger.log("getEloDatumByUid unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async setSalaryAndSkillGroup(txn: Txn, playerId: number, newSalary: number, skillGroup: SkillGroups): Promise<void> {
        this.logger.verbose(`Saving player ${playerId} with new salary ${newSalary}, skill group ${skillGroup}`);

        try {
            const player = await this.getPlayerById(txn, playerId);

            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${player.uid}> <Player.salary> "${newSalary}" .`);
            await this.crud.mutation(txn, mu);

            const mu2 = new dgraph.Mutation();
            mu2.setSetNquads(`<${player.uid}> <Player.skillGroup> "${skillGroup as number}" .`);
            await this.crud.mutation(txn, mu2);
        } catch (e) {
            this.logger.log("setSalaryAndSkillGroup: Could not set skill group and salary for player.");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getSalaryEloByPlayerId(txn: Txn, id: number): Promise<number> {
        this.logger.verbose(`Getting salary Elo for player ${id}`);

        try {
            const queryString = `{
              find_salaryElo(func: eq(Player.id, ${id})) {
                uid
                Player.id
                Player.name
                Player.elo
                Player.elodata {
                  uid
                  EloDatum.timestamp
                  EloDatum.elo
                  EloDatum.invalidated
                }
              }}
            `;
            
            const result = (await this.crud.query(txn, queryString)).getJson().find_salaryElo[0];

            const twoWeeksAgo: Date = new Date();
            twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
            const lastTwoWeeksElo = result["Player.elodata"].filter(e => {
                const eloDate = new Date(e["EloDatum.timestamp"] as string);
                return eloDate > twoWeeksAgo;
            }).filter(e => !e["EloDatum.invalidated"])
                .map(e => e["EloDatum.elo"] as number) as number[];

            const minElo = Math.min(...lastTwoWeeksElo);
            const maxElo = Math.max(...lastTwoWeeksElo);
            const nowElo = result["Player.elo"] as number;

            return (minElo + maxElo + nowElo) / 3.0;

        } catch (e) {
            this.logger.log(`getSalaryEloByPlayerId: Could not get salary elo for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getRoundWithEloData(txn: Txn, roundId: number): Promise<Round> {
        this.logger.verbose(`Getting EloData for round ${roundId}`);

        try {
            const queryString = `{
              find_elodata(func: eq(Round.id, ${roundId})) {
                uid
                Round.rid
                Round.elodata {
                  uid
                  EloDatum.next {
                    uid
                  }
                }
              }}
            `;
            const result = (await this.crud.query(txn, queryString)).getJson().find_elodata[0];

            this.logger.verbose(`First query received ${JSON.stringify(result)}`);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const newEDs: any[] = [];
            for (const eduid of result["Round.elodata"]) {
                const ed = (await this.getEloDatumByUid(txn, eduid.uid as string)).find_elo[0];
                newEDs.push(ed);
            }

            result.elodata = newEDs;

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result as Round;
        } catch (e) {
            this.logger.log(`getRoundWithEloData: Could not get elo data for round ${roundId}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }

    }

    async getRoundFromEloData(txn: Txn, uid: string): Promise<Round> {
        this.logger.verbose(`Getting round for EloData ${uid}`);

        try {
            const queryString = `{
              find_round(func: uid(${uid})) {
                uid
                EloDatum.round {
                  uid
                  Round.id
                }
              }}
            `;
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            const result = (await this.crud.query(txn, queryString)).getJson().find_round[0];

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result["EloDatum.round"] as Round;
        } catch (e) {
            this.logger.log(`getRoundFromEloData: Could not get round for elo data ${uid}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getRoundMetadataById(txn: Txn, roundId: number): Promise<{id: number; playedAt: string, orangeWon: boolean; scoreOrange: number; scoreBlue: number; blue: Array<{id: number; name: string; team: TeamColor; mvpr: number;}>; orange: Array<{id: number; name: string; team: TeamColor; mvpr: number;}>; uid: string; gameMode: GameMode; isScrim: boolean;}> {
        this.logger.verbose(`Getting Metadata for round ${roundId}`);

        try {
            const queryString = `{
              find_roundMetadata(func: eq(Round.id, ${roundId})) {
                uid
                Round.id
                Round.orangeWon
                Round.scoreOrange
                Round.scoreBlue
                Round.timestamp
                Round.blue {
                    PlayerStats.id
                    PlayerStats.player
                    PlayerStats.team
                    PlayerStats.mvpr
                }
                Round.orange {
                    PlayerStats.id
                    PlayerStats.player
                    PlayerStats.team
                    PlayerStats.mvpr
                }
                Round.gameMode
                Round.isScrim
              }}
            `;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            let result = (await this.crud.query(txn, queryString)).getJson().find_roundMetadata[0] as RoundMetadata;

            result.playedAt = result["Round.timestamp"];
            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result;
        } catch (e) {
            this.logger.log(`getRoundMetadataById: Could not get metadata for round ${roundId}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getConnectedRounds(txn: Txn, roundIds: number[]): Promise<number[]> {
        const connectedSet = new Set<number>();

        const recurse = async (rId: number): Promise<void> => {
            if (connectedSet.has(rId)) return;
            connectedSet.add(rId);

            // get the next nodes of this round
            // first, get this round from the DB along with its elo data
            const thisRound = await this.getRoundWithEloData(txn, rId);

            // for each elodata->next, get *that* round ID
            for (const ed of thisRound["Round.elodata"]) {
                this.logger.verbose(`${JSON.stringify(ed)}`);
                const nextUid = ed["EloDatum.next"]?.uid as string | undefined;
                if (nextUid) {
                    const next = await this.getRoundFromEloData(txn, nextUid);

                    // then recurse
                    await recurse(next["Round.id"] as number);
                }
            }
        };

        for (const roundId of roundIds) {
            await recurse(roundId);
        }

        // Don't include given roundIds in connected set
        for (const roundId of roundIds) {
            connectedSet.delete(roundId);
        }

        return Array.from(connectedSet).sort((r1, r2) => r1 - r2);
    }

    async getAllPlayers(txn: Txn): Promise<any> {
        this.logger.verbose(`Getting all players`);

        try {
            const queryString = `{
                data(func: has(Player.id)) {
                    uid
                    Player.name
                    Player.id
                    Player.skillGroup
                    Player.elo
                  }
            }`;
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            return (await this.crud.query(txn, queryString)).getJson().data;
        } catch (e) {
            this.logger.error(`Failed getting all players`);
            this.logger.error(e);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getAllEloData(txn: Txn): Promise<any> {
        this.logger.verbose(`Getting all players`);

        try {
            const queryString = `{
                data(func: has(EloDatum.player)) {
                    uid
                    EloDatum.timestamp
                    EloDatum.elo
                    EloDatum.invalidated
                    EloDatum.previous {
                      uid
                    }
                    EloDatum.next {
                      uid
                    }
                    EloDatum.player {
                      uid
                      Player.id
                    }
                  }
            }`;
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment
            const data = (await this.crud.query(txn, queryString)).getJson().data as Array<{
                uid: string;
                "EloDatum.timestamp": string;
                "EloDatum.elo": number;
                "EloDatum.invalidated"?: boolean;
                "EloDatum.previous"?: {uid: string;};
                "EloDatum.next"?: {uid: string;};
                "EloDatum.player": {uid: string; "Player.id": number;};
            }>;
            return data.map(d => ({
                uid: d.uid,
                timestamp: d["EloDatum.timestamp"],
                elo: d["EloDatum.elo"],
                invalidated: d["EloDatum.invalidated"] ?? false,
                previousUid: d["EloDatum.previous"]?.uid,
                nextUid: d["EloDatum.next"]?.uid,
                playerUid: d["EloDatum.player"].uid,
                playerId: d["EloDatum.player"]["Player.id"],
            }));
        } catch (e) {
            this.logger.error(`Failed getting all players`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async getAllRounds(txn: Txn): Promise<any> {
        this.logger.verbose(`Getting all rounds`);

        try {
            const queryString = `{
                data(func: has(Round.id)) {
                    uid
                    Round.id
                    Round.orangeWon
                    Round.gameMode
                    Round.isScrim
                    Round.timestamp
                    Round.scoreOrange
                    Round.scoreBlue
                  }
            }`;
            return (await this.crud.query(txn, queryString)).getJson().data;
        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("getRoundElo unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }

    }

    async getRoundElo(txn: Txn): Promise<any> {
        this.logger.verbose(`Getting all round elo`);

        try {
            const queryString = `{
                data(func: has(Round.id)) {
                    uid
                    Round.id
                    Round.elodata {
                      uid
                      EloDatum.timestamp
                      EloDatum.elo
                      EloDatum.invalidated
                      EloDatum.previous {
                        uid
                        EloDatum.elo
                      }
                      EloDatum.next {
                        uid
                        EloDatum.elo
                      }
                      EloDatum.player {
                        uid
                        Player.id
                      }
                  }
                }
            }`;

            const data = (await this.crud.query(txn, queryString)).getJson().data as Array<{
                uid: string;
                "Round.id": number;
                "Round.elodata": Array<{
                    uid: string;
                    "EloDatum.timestamp": string;
                    "EloDatum.elo": number;
                    "EloDatum.previous": {uid: string; "EloDatum.elo": number;};
                    "EloDatum.next": {uid: string; "EloDatum.elo": number;};
                    "EloDatum.invalidated"?: boolean;
                    "EloDatum.player": {uid: string; "Player.id": number;};
                }>;
            }>;
            
            return data.flatMap(d => d["Round.elodata"].flatMap(elo => ({
                roundUid: d.uid,
                roundId: d["Round.id"],
                eloUid: elo.uid,
                timestamp: elo["EloDatum.timestamp"],
                elo: elo["EloDatum.elo"],
                previousUid: elo["EloDatum.previous"]?.uid,
                previousElo: elo["EloDatum.previous"]?.["EloDatum.elo"],
                nextUid: elo["EloDatum.next"]?.uid,
                nextElo: elo["EloDatum.next"]?.["EloDatum.elo"],
                invalidated: elo["EloDatum.invalidated"] ?? false,
                playerUid: elo["EloDatum.player"].uid,
                playerId: elo["EloDatum.player"]["Player.id"],
            })));

        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("getRoundElo unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async saveRoundWithEloDatum(txn: Txn, gameStats: {id: number; orangeWon: boolean; scoreOrange: number; scoreBlue: number; blue: Array<{id: number; name: string; team: TeamColor; mvpr: number;}>; orange: Array<{id: number; name: string; team: TeamColor; mvpr: number;}>;}, uids: string[], gameMode: GameMode, isScrim: boolean): Promise<string> {
        this.logger.verbose(`Saving round stats for round ${gameStats.id}`);

        try {
            const uidsJsonObject = uids.map(uid => ({uid: uid}));
            const orangeJsonObject = gameStats.orange;
            const blueJsonObject = gameStats.blue;
            this.logger.verbose(`Resulting JSON objects: ${JSON.stringify(uidsJsonObject)}, ${JSON.stringify(orangeJsonObject)}, ${JSON.stringify(blueJsonObject)}`);
            const roundInput = {
                "Round.id": gameStats.id,
                "Round.timestamp": new Date(),
                "Round.gameMode": gameMode === GameMode.DOUBLES ? 0 : 1,
                "Round.isScrim": isScrim,
                "Round.orangeWon": gameStats.orangeWon,
                "Round.scoreOrange": gameStats.scoreOrange,
                "Round.scoreBlue": gameStats.scoreBlue,
                "Round.elodata": uidsJsonObject,
                "Round.blue": blueJsonObject.map(p => ({
                    ...p,
                    team: p.team === TeamColor.ORANGE ? 0 : 1,
                })),
                "Round.orange": orangeJsonObject.map(p => ({
                    ...p,
                    team: p.team === TeamColor.ORANGE ? 0 : 1,
                })),
            };

            const mu = new dgraph.Mutation();
            mu.setSetJson(roundInput);
            const result = await this.crud.mutation(txn, mu);
            return result.getUidsMap().arr_[0][1] as string;

        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("SaveRoundWithEloDatum unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async saveSeriesWithRounds(txn: Txn, seriesStats: {id: number; gameMode: GameMode; isScrim: boolean; numGames: number; gameStats: Array<{id: number; orangeWon: boolean; scoreOrange: number; scoreBlue: number; blue: Array<{id: number; name: string; team: TeamColor; mvpr: number;}>; orange: Array<{id: number; name: string; team: TeamColor; mvpr: number;}>;}>;}, uids: string[]): Promise<string> {
        this.logger.verbose(`Saving series ${seriesStats.id}`);

        try {
            const seriesInput = {
                "Series.id": seriesStats.id,
                "Series.timestamp": new Date(),
                "Series.numrounds": uids.length,
                "Series.rounds": uids.map(uid => ({uid: uid})),
            };

            const mu = new dgraph.Mutation();
            mu.setSetJson(seriesInput);
            const result = await this.crud.mutation(txn, mu);
            return result.getUidsMap().arr_[0][1] as string;

        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("SaveSeriesWithRounds unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async createNewPlayer(txn: Txn, id: number, name: string, salary: number, skillGroup: number, elo: number): Promise<string> {
        this.logger.verbose(`Creating player ${id}`);

        try {
            // Create the new player object
            const player = {
                "uid": "_:p1",
                "Player.id": id,
                "Player.name": name,
                "Player.elo": elo,
                "Player.skillGroup": skillGroup,
                "Player.salary": salary,
            };

            const existsPlayer = await this.getPlayerById(txn, id);

            if (!existsPlayer) {
                // Send it to the DB
                const mu = new dgraph.Mutation();
                mu.setSetJson(player);
                const result = await this.crud.mutation(txn, mu);
                const newPlayer: string = result.getUidsMap().arr_[0][1];

                return newPlayer;
            }

            this.logger.warn(`Warning: Player ${id} already exists in EloDB`);
            await this.setSalaryAndSkillGroup(txn, id, salary, skillGroup);
            return existsPlayer;

        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("CreateNewPlayer unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async setEloByPlayerId(txn: Txn, id: number, elo: number, timestamp?: Date): Promise<string> {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);

        try {
            // Get the UID of the player we're modifying
            const player = await this.getPlayerById(txn, id);
            const puid: string = player.uid;

            // Check for null elodata in the query
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const elos: any[] = player["Player.elodata"] ?? [];
            // player.elodata = player.elodata ?? [];

            // Create the new elo datum
            const ed = {
                "uid": "_:ed1",
                "EloDatum.timestamp": timestamp ?? new Date(),
                "EloDatum.elo": elo,
                "EloDatum.player": {"uid": puid},
            };

            // Send it to the DB
            const mu = new dgraph.Mutation();
            mu.setSetJson(ed);

            const result = await this.crud.mutation(txn, mu);
            const newElo: string = result.getUidsMap().arr_[0][1];

            // We now use the resulting UID to get the datum we just saved back
            // from the DB
            const eloObject = (await this.getEloDatumByUid(txn, newElo)).find_elo[0];

            if (elos.length) {
                // Now that the datum is saved, add it to the player's ELO history
                // First, find which item in the history list is the latest (it
                // should have no 'next' field)
                let lastDatumIndex = 0;
                while (lastDatumIndex < elos.length) {
                    if (elos[lastDatumIndex]["EloDatum.next"]) {
                        lastDatumIndex += 1;
                    } else {
                        break;
                    }
                }

                // Set that item's next field to the new datum
                player["Player.elodata"][lastDatumIndex].next = eloObject.uid;

                // And set the new datum's previous field to that item
                eloObject["EloDatum.previous"] = {"uid": elos[lastDatumIndex].uid};
            } else {
                player["Player.elodata"] = [eloObject];
            }

            // Finally, push the new datum onto the list
            elos.push(eloObject);

            // Make sure to update the player's elo with the new value
            player["Player.elo"] = eloObject["EloDatum.elo"];

            // Send the new player object back to the DB
            // Note that this also updates the two elo data in question!
            const mu2 = new dgraph.Mutation();
            mu2.setSetJson(player);
            await this.crud.mutation(txn, mu2);

            return eloObject.uid;
        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("setEloByPlayerId: Player elo change unsuccessful");
            this.logger.verbose(`Attempted to save ${elo} for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async startNewEloChainByID(txn: Txn, id: number, elo: number): Promise<string> {
        this.logger.verbose(`Starting new EloChain with elo: ${elo} for player ${id}`);

        try {
            // Get the UID of the player we're modifying
            const player = await this.getPlayerById(txn, id);
            const puid: string = player.uid;

            // Create the new elo datum
            const ed = {
                "uid": "_:ed1",
                "EloDatum.timestamp": new Date(),
                "EloDatum.elo": elo,
                "EloDatum.player": {"uid": puid},
            };

            // Send it to the DB
            const mu = new dgraph.Mutation();
            mu.setSetJson(ed);
            const result = await this.crud.mutation(txn, mu);
            const newEloUid: string = result.getUidsMap().arr_[0][1];

            // We now use the resulting UID to get the datum we just saved back
            // from the DB
            const eloObject = (await this.getEloDatumByUid(txn, newEloUid)).find_elo[0];

            // Break the chain here. Essentially, set player.elodata to
            // empty, then add back *only* this new ED we just created. The old
            // EDs will still have their link to the player (theoretically), so
            // we can still query them.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const elos: any[] = player["Player.elodata"];
            for (const e of elos) {
                await this.invalidateEloByUid(txn, e.uid as string);
            }
            elos.push(eloObject);
            player["Player.elodata"] = elos;

            // Make sure to update the player's elo with the new value
            player["Player.elo"] = eloObject["EloDatum.elo"];

            // Send the new player object back to the DB
            // Note that this also updates the two elo data in question!
            const mu2 = new dgraph.Mutation();
            mu2.setSetJson(player);
            await this.crud.mutation(txn, mu2);

            return eloObject.uid;
        }  catch (e) {
            this.logger.error(e);
            this.logger.verbose("StartNewEloChain unsuccessful.");
            this.logger.verbose(`Attempted to save ${elo} for player id ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async setEloByUid(txn: Txn, uid: string, elo: number): Promise<void> {
        this.logger.verbose(`Saving elo ${elo} to elo datum ${uid}`);

        try {
            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${uid}> <EloDatum.elo> "${elo}" .`);
            await this.crud.mutation(txn, mu);
        }  catch (e) {
            this.logger.error(e);
            this.logger.verbose("setEloByUid: Elo datum change unsuccessful");
            this.logger.verbose(`Attempted to save ${elo} for uid ${uid}`);
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }

    async invalidateEloByUid(txn: Txn, uid: string): Promise<void> {
        this.logger.verbose(`Invalidating elo datum ${uid}`);

        try {
            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${uid}> <EloDatum.invalidated> "true" .`);

            await this.crud.mutation(txn, mu);
        } catch (e) {
            this.logger.error(e);
            this.logger.verbose("invalidateEloByUid unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                throw new Error("Unexpected Transaction Aborted! (Transaction should not have committed here)");
            } else {
                throw e;
            }
        }
    }
}
