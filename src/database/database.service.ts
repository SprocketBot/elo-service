import { Injectable, Logger } from '@nestjs/common';
import { EloData, GameMode, MatchSummary, SalaryPayloadItem, SeriesStatsPayload, SkillGroups } from '../elo/elo.types';
import { Player, Round, RoundMetadata} from '../elo/elo.types';
import { PlayerEloRepository } from './repositories/playerElo.repository';
import dgraph, { DgraphClient, DgraphClientStub } from 'dgraph-js';

@Injectable()
export class DatabaseService {
    private readonly logger = new Logger(DatabaseService.name);
    private clientStub: DgraphClientStub;
    private client: DgraphClient;

    constructor(
        readonly playerEloRepository: PlayerEloRepository,
    ) {
        this.clientStub = dgraph.clientStubFromCloudEndpoint(
            process.env.DGRAPH_DATABASE_URL,
            process.env.DGRAPH_API_KEY
        );

        this.client = new dgraph.DgraphClient(this.clientStub);
    }

    async getEloByPlayerId(id: number): Promise<number> {
        const txn = this.client.newTxn();
        try {
            const query = `{
                                find_player(func: eq(Player.id, ${id})) {
                                    Player.id
                                    Player.name
                                    Player.elo
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            this.logger.verbose(`Getting elo for player ${id}: ${result.getJson().find_player[0].elo}.`);
            return result.getJson().find_player[0]["Player.elo"];
        } catch (e) {
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }
    }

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
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }
    }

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
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }
    }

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
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        } finally {
            await txn.discard();
        }
    }

    async setEloByPlayerId(id: number, elo: number): Promise<string> {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);

        try {
            // Get the UID of the player we're modifying
            let player = await this.getPlayerById(id);
            const puid: string = player["uid"];

            // Check for null elodata in the query
            let elos: Array<any> = player["Player.elodata"] ?? [];
            //player.elodata = player.elodata ?? [];

            // Create the new elo datum
            const ed = {
                uid: "_:ed1",
                "EloDatum.timestamp": new Date(),
                "EloDatum.elo": elo,
                "EloDatum.player": {"uid": puid},
            }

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

            // Now that the datum is saved, add it to the player's ELO history
            // First, find which item in the history list is the latest (it
            // should have no 'next' field)
            let lastDatumIndex = 0;
            while (elos && lastDatumIndex < elos.length) {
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

            // Finally, push the new datum onto the list
            elos.push(eloObject);

            // Make sure to update the player's elo with the new value
            player["Player.elo"] = eloObject.elo;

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
            this.logger.verbose("Player elo change unsuccessful");
            this.logger.verbose(`Attempted to save ${elo} for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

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
            console.log(`Could not set elo for datum ${uid}.`);
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

    async getPlayersInSkillGroup(sg: SkillGroups): Promise<Array<Player>> {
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
            console.log("Could not get players in skill group.");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

    }

    async setSkillGroupAndSalary(deltaP: SalaryPayloadItem): Promise<void> {
        this.logger.verbose(`Saving player ${deltaP.playerId} with new salary ${deltaP.newSalary}, skill group change ${deltaP.sgDelta}, and stiffness ${deltaP.degreeOfStiffness}`);

        try {
            const player = await this.getPlayerById(deltaP.playerId);
            const newSkillGroup = player["Player.skillGroup"] + deltaP.sgDelta;
            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${player.uid}> <Player.salary> "${deltaP.newSalary}" .`);

            const mu2 = new dgraph.Mutation();
            mu2.setSetNquads(`<${player.uid}> <Player.skillGroup> "${newSkillGroup}" .`)

            const req = new dgraph.Request();
            req.setMutationsList([mu, mu2]);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);
        } catch (e) {
            console.log("Could not set skill group and salary for player.");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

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
                const eloDate = new Date(e["EloDatum.timestamp"]);
                return eloDate > twoWeeksAgo;
            }).map(e => e["EloDatum.elo"]);

            const minElo = Math.min(...lastTwoWeeksElo);
            const maxElo = Math.max(...lastTwoWeeksElo);
            const nowElo = result["Player.elo"];

            return (minElo + maxElo + nowElo) / 3.;

        } catch (e) {
            console.log(`Could not get salary elo for player ${id}`);
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

    async saveRoundWithEloDatum(gameStats: MatchSummary, uids: Array<string>, gameMode: GameMode, isScrim: boolean): Promise<string> {
        this.logger.verbose(`Saving round stats for round ${gameStats.id}`);

        try {
            const uidsJsonObject = uids.map(uid => { return {uid: uid}; });
            const orangeJsonObject = gameStats.orange;
            const blueJsonObject = gameStats.blue;
            this.logger.verbose(`Resulting JSON objects: ${JSON.stringify(uidsJsonObject)}, ${JSON.stringify(orangeJsonObject)}, ${JSON.stringify(blueJsonObject)}`);
            const roundInput = {
                "Round.id": gameStats.id,
                "Round.timestamp": new Date(),
                "Round.gameMode": gameMode,
                "Round.isScrim": isScrim,
                "Round.orangeWon": gameStats.orangeWon,
                "Round.scoreOrange": gameStats.scoreOrange,
                "Round.scoreBlue": gameStats.scoreBlue,
                "Round.elodata": uidsJsonObject,
                "Round.blue": blueJsonObject,
                "Round.orange": orangeJsonObject 
            }

            const mu = new dgraph.Mutation();
            mu.setSetJson(roundInput);
            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            const result = await this.client.newTxn().doRequest(req);
            return result.getUidsMap().arr_[0][1];
        } catch (e) {
            console.log("Round save mutation unsuccessful.");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

    }

    async saveSeriesWithRounds(seriesStats: SeriesStatsPayload, uids: Array<string>): Promise<string> {
        this.logger.verbose(`Saving series ${seriesStats.id}`);

        try {
            const seriesInput = {
                "Series.id": seriesStats.id,
                "Series.timestamp": new Date(),
                "Series.numrounds": uids.length,
                "Series.rounds": uids.map(uid => { return {uid: uid}; })
            }

            const mu = new dgraph.Mutation();
            mu.setSetJson(seriesInput);
            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            const result = await this.client.newTxn().doRequest(req);
            return result.getUidsMap().arr_[0][1];
        } catch (e) {
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

    }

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
            let newEDs = [];
            for (const eduid of result["Round.elodata"]) {
                const ed = (await this.getEloDatumByUid(eduid.uid)).find_elo[0];
                newEDs.push(ed);
            }

            result.elodata = newEDs;
            
            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result;
        } catch (e) {
            console.log(`Could not get elo data for round ${roundId}`);
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

    }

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
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_round[0];

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result["EloDatum.round"];
        } catch (e) {
            console.log(`Could not get round for elo data ${uid}`);
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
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
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_roundMetadata[0];

            this.logger.verbose(`Received ${JSON.stringify(result)}`);
            return result;
        } catch (e) {
            console.log(`Could not get elo data for round ${roundId}`);
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

    async getConnectedRounds(roundIds: number[]): Promise<number[]> {
        const connectedSet = new Set<number>();

        const recurse = async (rId: number) => {
            if (connectedSet.has(rId)) return;
            else connectedSet.add(rId);

            // get the next nodes of this round
            // first, get this round from the DB along with its elo data
            const thisRound = await this.getRoundWithEloData(rId);

            // for each elodata->next, get *that* round ID
            for (const ed of thisRound["Round.elodata"]) {
                this.logger.verbose(`${JSON.stringify(ed)}`);
                const nextUid = ed["EloDatum.next"]?.uid;
                if(nextUid) {
                    const next = await this.getRoundFromEloData(nextUid);

                    // then recurse
                    await recurse(next["Round.id"]);
                }
            }

        }

        for (const roundId of roundIds) {
            await recurse(roundId);
        }

        // Don't include given roundIds in connected set
        for (const roundId of roundIds) {
            connectedSet.delete(roundId);
        }

        return Array.from(connectedSet).sort((r1, r2) => r1 - r2);
    }

}
