import { Injectable, Logger } from '@nestjs/common';
import { SalaryPayloadItem, SkillGroups } from '../elo/elo.types';
import { Player } from '../elo/elo.types';
import { PlayerEloRepository } from './repositories/playerElo.repository';

@Injectable()
export class DatabaseService {
    private readonly logger = new Logger(DatabaseService.name);

    constructor(
        readonly playerEloRepository: PlayerEloRepository
    ){}

    async getEloByPlayerId(id: number): Promise<number> {
        const val = await this.playerEloRepository.findEloById(id); 
        console.log(val);
        return val[0];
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
