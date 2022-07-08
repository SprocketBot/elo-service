import { Injectable, Logger } from '@nestjs/common';
import { MatchSummary, SalaryPayloadItem, SeriesStatsPayload, SkillGroups } from '../elo/elo.types';
import { Player } from '../elo/elo.types';
import { PlayerEloRepository } from './repositories/playerElo.repository';
import dgraph, { DgraphClient, DgraphClientStub, Txn } from 'dgraph-js';
import { time } from 'console';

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
                                find_player(func: eq(pid, ${id})) {
                                    name
                                    id
                                    elo
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            this.logger.verbose(`Getting elo for player ${id}: ${result.getJson().find_player[0].elo}.`);
            return result.getJson().find_player[0].elo;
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
                                find_player(func: eq(pid, ${id})) {
                                    uid
                                    id
                                    name
                                    elo
                                    skillGroup
                                    salary
                                    elodata {
                                        uid
                                        elo
                                        next
                                        previous
                                    }
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson();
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

    async getEloDatum(ts: Date): Promise<any> {
        // TODO: Refactor these methods to put boilerplate in its own wrapper method.
        const txn = this.client.newTxn();
        try {
            const query = `{
                                find_elo(func: eq(timestamp, ${ts})) {
                                    uid
                                    elo
                                    next
                                    previous
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson();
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
        // TODO: Refactor these methods to put boilerplate in its own wrapper method.
        const txn = this.client.newTxn();
        try {
            const query = `{
                                find_elo(func: uid("${uid}")) {
                                    uid
                                    elo
                                    next
                                    previous
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson();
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
            let player = (await this.getPlayerById(id)).find_player[0];
            const puid: string = player.uid;

            // Check for null elodata in the query
            let elos: Array<any> = player.elodata ?? [];
            player.elodata = player.elodata ?? [];

            // Create the new elo datum
            const ed = {
                uid: "_:ed1",
                timestamp: new Date(),
                elo: elo,
                player: puid,
                previous: {}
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
            while (player.elodata && lastDatumIndex < player.elodata.length) {
                if (player.elodata[lastDatumIndex].next) {
                    lastDatumIndex += 1;
                } else {
                    break;
                }
            }

            // Set that item's next field to the new datum
            player.elodata[lastDatumIndex].next = eloObject.uid;

            // And set the new datum's previous field to that item
            eloObject.previous = elos[lastDatumIndex].uid;

            // Finally, push the new datum onto the list
            elos.push(eloObject);

            // Make sure to update the player's elo with the new value
            player.elo = eloObject.elo;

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

    async getPlayersInSkillGroup(sg: SkillGroups): Promise<Array<Player>> {
        this.logger.verbose(`Getting all players in skill group ${sg}`);

        try {
            const queryString = `{
              query(func: eq(skillGroup, ${sg})) {
                pid
                name
                elo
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
            const player = (await this.getPlayerById(deltaP.playerId)).find_player[0];
            const newSkillGroup = player.skillGroup + deltaP.sgDelta;
            const mu = new dgraph.Mutation();
            mu.setSetNquads(`<${player.uid}> <salary> "${deltaP.newSalary}" .`);

            const mu2 = new dgraph.Mutation();
            mu2.setSetNquads(`<${player.uid}> <skillGroup> "${newSkillGroup}" .`)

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
              find_salaryElo(func: eq(pid, ${id})) {
                uid
                id
                name
                elo
                elodata {
                  uid
                  timestamp
                  elo
                }
              }}
            `;
            const req = new dgraph.Request();
            req.setQuery(queryString);
            req.setCommitNow(true);
            const result = (await this.client.newTxn().doRequest(req)).getJson().find_salaryElo[0];

            const twoWeeksAgo: Date = new Date();
            twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
            const lastTwoWeeksElo = result.elodata.filter(e => {
                const eloDate = new Date(e.timestamp);
                return eloDate > twoWeeksAgo;
            }).map(e => e.elo);

            const minElo = Math.min(...lastTwoWeeksElo);
            const maxElo = Math.max(...lastTwoWeeksElo);
            const nowElo = result.elo;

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

    async saveRoundWithEloDatum(gameStats: MatchSummary, uids: Array<string>): Promise<string> {
        //this.logger.verbose(`Saving round stats for round ${gameStats.id}`);

        try {
            const orangeUids = await Promise.all(gameStats.orange.map(async o => (await this.getPlayerById(o.id)).find_player[0].uid));
            const blueUids = await Promise.all(gameStats.blue.map(async b => (await this.getPlayerById(b.id)).find_player[0].uid));
            //this.logger.verbose(`Uids in save round: ${JSON.stringify(uids)}, ${JSON.stringify(orangeUids)}, ${JSON.stringify(blueUids)}`);
            const uidsJsonObject = uids.map(uid => { uid: uid });
            const orangeJsonObject = orangeUids.map(uid => { uid: uid });
            const blueJsonObject = blueUids.map(uid => { uid: uid });
            //this.logger.verbose(`Resulting JSON objects: ${JSON.stringify(uidsJsonObject)}, ${JSON.stringify(orangeJsonObject)}, ${JSON.stringify(blueJsonObject)}`);
            const roundInput = {
                id: gameStats.id,
                timestamp: new Date(),
                orangeWon: gameStats.orangeWon,
                scoreOrange: gameStats.scoreOrange,
                scoreBlue: gameStats.scoreBlue,
                elodata: {},
                blue: {},
                orange: {}
            }

            const mu = new dgraph.Mutation();
            mu.setSetJson(roundInput);
            const req = new dgraph.Request();
            req.setMutationsList([mu]);
            req.setCommitNow(true);
            const result = await this.client.newTxn().doRequest(req);
            // this.logger.verbose(`Got ${JSON.stringify(result.getUidsMap())} from round save`);
            // this.logger.verbose(`Returning Uid ${result.getUidsMap().arr_[0][1]}`);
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
                id: seriesStats.id,
                timestamp: new Date(),
                numrounds: uids.length,
                rounds: {} // uids.map(uid => { uid: uid })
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
}
