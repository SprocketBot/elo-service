import { Injectable, Logger } from '@nestjs/common';
import { DgraphService } from '@paulm17/nestjs-dgraph';
import { SalaryPayloadItem, SkillGroups } from '../elo/elo.types';
import { Player } from '../elo/elo.types';
import { PlayerEloRepository } from './repositories/playerElo.repository';
import { Mutation, Operation } from 'dgraph-js';
import dgraph from 'dgraph-js';

@Injectable()
export class DatabaseService {
    private readonly logger = new Logger(DatabaseService.name);

    constructor(
        readonly playerEloRepository: PlayerEloRepository,
    ){
        this.logger.verbose(`Database configuration.`)
        this.logger.verbose(`Host: ${process.env.DATABASE_HOST}`)
        this.logger.verbose(`Type: ${process.env.DATABASE_TYPE}`)
        this.logger.verbose(`User: ${process.env.DATABASE_USER}`)
        this.logger.verbose(`Port: ${process.env.DATABASE_PORT}`)
        this.logger.verbose(`Protocol: ${process.env.DATABASE_PROTOCOL}`)
        this.logger.verbose(`Password: ${process.env.DATABASE_PASSWORD}`)


    }

    async getEloByPlayerId(id: number): Promise<dgraph.Response> {
        //const val = await this.playerEloRepository.findEloById(id); 
        console.log('creating client stub and client');
        const clientStub = dgraph.clientStubFromCloudEndpoint(
            'https://throbbing-field-240030.us-west-2.aws.cloud.dgraph.io/graphql',
            'NWEzZTQ1YjQ3MmNmYjUwOWUzMzUxZThjZjVhYjI4Mjg='
        )
        const client = new dgraph.DgraphClient(clientStub);
        console.log('starting new transaction');
        const txn = client.newTxn();

        try {
            console.log('trying query');
            const query =`query MyQuery {
                              aggregatePlayer() {
                              }
                            }`;
            const result = await txn.query(query);
            console.log(result.getJson());
            console.log('commiting transaction');
            await txn.commit();
            clientStub.close();
            return result;
        } catch(e) {
            console.log("Query unsuccessful");
            if (e === dgraph.ERR_ABORTED) {
                console.log("Transaction aborted.");
            } else {
                throw e;
            }
        }finally {
            console.log('discarding transaction');
            await txn.discard();
        }
    }

    setEloByPlayerId(id: number, elo: number):void {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);
        console.log(`Saving elo ${elo} for player ${id}`);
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
