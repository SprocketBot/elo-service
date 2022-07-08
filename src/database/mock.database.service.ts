import { Injectable, Logger } from '@nestjs/common';
import { MatchSummary, SalaryPayloadItem, SeriesStatsPayload, SkillGroups } from '../elo/elo.types';
import { Player } from '../elo/elo.types';

@Injectable()
export class MockDatabaseService {
    private readonly logger = new Logger(MockDatabaseService.name);

    getEloByPlayerId(id: number):number {
        return 1500;
    }

    setEloByPlayerId(id: number, elo: number):void {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);
        // Should we have two methods here? One for directly adding an elo to a
        // player's elo history, and one for saving from a series/round process?
        // Just for LO purposes? 

        // Also, what does a player's elo history mean? Do we *really* need a
        // history of the player's elo, or do we keep only one number per player
        // and depend on the graph to build history? 
    }

    getPlayersInSkillGroup(sg: SkillGroups): Array<Player> {
        return new Array(
            {pid: 1},
            {pid: 2},
            {pid: 3},
        );
    }

    setSkillGroupAndSalary(deltaP: SalaryPayloadItem): void {
        this.logger.verbose(`Saving player ${deltaP.playerId} with new salary ${deltaP.newSalary}, 
                        skill group change ${deltaP.sgDelta}, and stiffness ${deltaP.degreeOfStiffness}`);
    }

    async getSalaryEloByPlayerId(pid: number): Promise<number> {
        return 1500.;
    }

    async saveRoundWithEloDatum(gs: MatchSummary, uids: Array<string>): Promise<string> {
        return "0";
    }

    async saveSeriesWithRounds(series: SeriesStatsPayload, uids: Array<string>): Promise<string> {
        return "0";
    }
}
