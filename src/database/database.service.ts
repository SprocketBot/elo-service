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

    async getPlayerById(id: number): Promise<string> {
        const txn = this.client.newTxn();
        try {
            const query =   `{
                                find_player(func: eq(id, ${id})) {
                                    uid
                                }
                            }`;
            const result = await txn.query(query);
            await txn.commit();
            return result.getJson().find_player[0].uid;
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
        // Currently, this function only saves a new elo datum. it does not link
        // this new datum to the previous, update the previous head's next link,
        // or add this datum to the player's elodata history. That gives us a
        // short todo list here:

        // 1) Link this new elo datum to previous head
        // 2) Make the previous field in the new ED the previous head
        // 3) Add the new ED to player's elodata list

        this.logger.verbose(`Saving elo ${elo} for player ${id}`);
        const txn = this.client.newTxn();
        const uid:string = await this.getPlayerById(id);
        const ed = {
            uid: "_:ed1",
            timestamp: new Date(),
            elo: elo,
            player: uid,
        }
        const mu = new dgraph.Mutation();
        mu.setSetJson(ed);
        try {
            const result = await txn.mutate(mu);
            this.logger.verbose(`Result of mutation: ${result} ${JSON.stringify(result.getJson())}`);
            await txn.commit();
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
