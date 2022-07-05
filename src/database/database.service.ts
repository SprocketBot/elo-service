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
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);
        console.log(`Saving elo ${elo} for player ${id}`);
        const uid:string = await this.getPlayerById(id);
        const ed = {
            timestamp: new Date(),
            elo: elo,
            player: uid,
            previous: "",
            next: ""
        }
        const mu = new dgraph.Mutation();
        mu.setSetJson(ed);
        const txn = this.client.newTxn();
        try {
            await txn.mutate(mu);
            txn.commit();
        } catch(e) {
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }

        // Should we have two methods here? One for directly adding an elo to a
        // player's elo history, and one for saving from a series/round process?
        // Just for LO purposes? 

        // Also, what does a player's elo history mean? Do we *really* need a
        // history of the player's elo, or do we keep only one number per player
        // and depend on the graph to build history? 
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
