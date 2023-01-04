import {Injectable, Logger} from "@nestjs/common";
import type {ManualSkillGroupChange} from "src/elo-connector";

import type {
    Player, SalaryPayloadItem, SkillGroups,
} from "../elo/elo.types";

@Injectable()
export class MockDatabaseService {
    private readonly logger = new Logger(MockDatabaseService.name);

    getEloByPlayerId(): number {
        return 1500;
    }

    setEloByPlayerId(id: number, elo: number): void {
        this.logger.verbose(`Saving elo ${elo} for player ${id}`);
        // Should we have two methods here? One for directly adding an elo to a
        // player's elo history, and one for saving from a series/round process?
        // Just for LO purposes?

        // Also, what does a player's elo history mean? Do we *really* need a
        // history of the player's elo, or do we keep only one number per player
        // and depend on the graph to build history?
    }

    getPlayersInSkillGroup(): Player[] {
        return [
            {pid: 1},
            {pid: 2},
            {pid: 3},
        ];
    }

    setSkillGroupAndSalary(deltaP: SalaryPayloadItem): void {
        this.logger.verbose(`Saving player ${deltaP.playerId} with new salary ${deltaP.newSalary}, 
                        skill group change ${deltaP.sgDelta}, and stiffness ${deltaP.degreeOfStiffness}`);
    }

    async getSalaryEloByPlayerId(): Promise<number> {
        return 1500.0;
    }

    async saveRoundWithEloDatum(): Promise<string> {
        return "0";
    }

    async saveSeriesWithRounds(): Promise<string> {
        return "0";
    }

    async setSalaryAndModifySkillGroup(): Promise<void> {

    }

    async setSalaryAndSkillGroup(id: number, salary: number, skillGroup: SkillGroups): Promise<void> {
        console.log(`Setting salary and skillGroup. id: ${id}, salary: ${salary}, skillGroup: ${skillGroup}`);
    }

    async startNewEloChainByID(id: number, elo: number): Promise<string> {
        const retStr = `Starting new elo chain by ID: ${id}, with elo ${elo}`;
        console.log(retStr);
        return retStr;
    }
}
