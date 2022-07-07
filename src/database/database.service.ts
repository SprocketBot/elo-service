import { Injectable, Logger } from '@nestjs/common';
import { SalaryPayloadItem, SkillGroups } from '../elo/elo.types';
import { Player } from '../elo/elo.types';
import { PlayerEloRepository } from './repositories/playerElo.repository';
import dgraph, { DgraphClient, DgraphClientStub, Txn } from 'dgraph-js';

@Injectable()
export class DatabaseService {
    private readonly logger = new Logger(DatabaseService.name);
    private clientStub: DgraphClientStub;
    private client: DgraphClient;

    constructor(
        readonly playerEloRepository: PlayerEloRepository,
    ){
        this.clientStub = dgraph.clientStubFromCloudEndpoint(
            process.env.DGRAPH_DATABASE_URL,
            process.env.DGRAPH_API_KEY
        );

        this.client = new dgraph.DgraphClient(this.clientStub);
    }

    async getEloByPlayerId(id: number): Promise<number> {
        const txn = this.client.newTxn();
        try {
            const query =   `{
                                find_player(func: eq(id, ${id})) {
                                    name
                                    id
                                    elo
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson().find_player[0].elo;
        } catch(e) {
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
            const query =   `{
                                find_player(func: eq(id, ${id})) {
                                    uid
                                    id
                                    name
                                    elo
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
        } catch(e) {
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
            const query =   `{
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
        } catch(e) {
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
            const query =   `{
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
        } catch(e) {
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

    async setEloByPlayerId(id: number, elo: number): Promise<void> {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);

        try {
            let player = (await this.getPlayerById(id)).find_player[0];
            this.logger.verbose(`Player object from DB: ${JSON.stringify(player)}`);
            const puid:string = player.uid;
            let elos:Array<any> = player.elodata?? [];

            // Create the new elo datum
            const ed = {
                uid: "_:ed1",
                timestamp: new Date(),
                elo: elo,
                player: puid,
                previous: {}
            }
            this.logger.verbose(`Local elodatum: ${JSON.stringify(ed)}`)

            // Send it to the DB
            const mu = new dgraph.Mutation();
            mu.setSetJson(ed);

            const txn = this.client.newTxn();
            const result = await txn.mutate(mu);
            this.logger.verbose(`UIDs map for mutation: ${JSON.stringify(result.getUidsMap())}`);
            const newElo:string = result.getUidsMap().arr_[0][1];            
            await txn.commit();

            const eloObject = (await this.getEloDatumByUid(newElo)).find_elo[0];
            this.logger.verbose(`New Elo Datum object: ${JSON.stringify(eloObject)}`);

            // Now that the datum is saved, add it to the player's ELO history
            player.elodata[0].next = eloObject.uid; // This should be a walk of the list, position not guaranteed
            eloObject.previous = elos[0].uid; // Alternatively, sort the list array at each save
            elos.push(eloObject);

            // Make sure to update their elo with the new value
            player.elo = eloObject.elo;
            this.logger.verbose(`Player after local mutation: ${JSON.stringify(player)}`)

            // Send the new player object back to the DB
            const mu2 = new dgraph.Mutation();
            mu2.setSetJson(player);

            const req = new dgraph.Request();
            req.setMutationsList([mu2]);
            req.setCommitNow(true);
            await this.client.newTxn().doRequest(req);

            // This is just for verification that the mutation worked. 
            const newPlayer = (await this.getPlayerById(id)).find_player[0];
            this.logger.verbose(`Player is now ${JSON.stringify(newPlayer)}`);
            this.logger.verbose(`Transaction committed. Mutation successful`);
        } catch(e) {
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }
    }

    getPlayersInSkillGroup(sg: SkillGroups): Array<Player> {
        return new Array(
            {id: 1},
            {id: 2},
            {id: 3},
        );
    }

    setSkillGroupAndSalary(deltaP: SalaryPayloadItem): void {
        this.logger.verbose(`Saving player ${deltaP.playerId} with new salary ${deltaP.newSalary}, 
                        skill group change ${deltaP.sgDelta}, and stiffness ${deltaP.degreeOfStiffness}`);
    }
}
