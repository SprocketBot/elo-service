import { Injectable, Logger } from '@nestjs/common';
import { SalaryPayloadItem, SkillGroups } from 'src/elo/elo.types';
import { Player } from 'src/elo/elo.types';

@Injectable()
export class DatabaseService {
    private readonly logger = new Logger(DatabaseService.name);

    getEloByPlayerId(id: number):number {
        return 1500;
    }

    setEloByPlayerId(id: number, elo: number):void {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);
        console.log(`Saving elo ${elo} for player ${id}`);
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
