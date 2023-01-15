import {Process, Processor} from "@nestjs/bull";
import {Logger} from "@nestjs/common";
import type {EloOutput} from "@sprocketbot/elo-connector";
import {EloBullQueue, EloEndpoint, EloSchemas, ProcessSalariesBy} from "@sprocketbot/elo-connector";
import {Job} from "bull";

import {EloService} from "./elo.service";

@Processor(EloBullQueue)
export class EloConsumer {
    private readonly logger = new Logger(EloConsumer.name);

    constructor(private readonly eloService: EloService) {}

    @Process(EloEndpoint.ImportGame)
    async importGame(job: Job): Promise<EloOutput<EloEndpoint.ImportGame>> {
        const input = EloSchemas[EloEndpoint.ImportGame].input.parse(job.data);

        await this.eloService.importGame(input.gameId);
        return true;
    }

    @Process(EloEndpoint.ImportOrganization)
    async importOrganization(job: Job): Promise<EloOutput<EloEndpoint.ImportOrganization>> {
        const input = EloSchemas[EloEndpoint.ImportOrganization].input.parse(job.data);

        await this.eloService.importOrganization(input.organizationId);
        return true;
    }

    @Process(EloEndpoint.ImportSkillGroup)
    async importSkillGroup(job: Job): Promise<EloOutput<EloEndpoint.ImportSkillGroup>> {
        const input = EloSchemas[EloEndpoint.ImportSkillGroup].input.parse(job.data);

        await this.eloService.importSkillGroup(
            input.skillGroupId,
            input.ordinal,
            input.startValues,
            input.gameId,
            input.organizationId,
            input.buckets,
        );
        return true;
    }

    @Process(EloEndpoint.ImportPlayer)
    async importPlayer(job: Job): Promise<EloOutput<EloEndpoint.ImportPlayer>> {
        const input = EloSchemas[EloEndpoint.ImportPlayer].input.parse(job.data);

        await this.eloService.importPlayer(
            input.playerId,
            input.gameId,
            input.organizationId,
            input.skillGroupId,
            input.salary,
        );
        return true;
    }

    @Process(EloEndpoint.ProcessSalaries)
    async processSalaries(job: Job): Promise<EloOutput<EloEndpoint.ProcessSalaries>> {
        const input = EloSchemas[EloEndpoint.ProcessSalaries].input.parse(job.data);

        if (input.by === ProcessSalariesBy.GameAndOrganization) {
            return this.eloService.salariesByGameAndOrganizationForeignId(
                input.gameId,
                input.organizationId,
                input.processRankouts,
            );
        } else if (input.by === ProcessSalariesBy.SkillGroup) {
            return this.eloService.salariesBySkillGroupForeignId(input.skillGroupId, input.processRankouts);
        } else {
            return [await this.eloService.salariesByPlayerForeignId(input.playerId, input.processRankouts)];
        }
    }

    @Process(EloEndpoint.ProcessMatch)
    async processMatch(job: Job): Promise<EloOutput<EloEndpoint.ProcessMatch>> {
        const input = EloSchemas[EloEndpoint.ProcessMatch].input.parse(job.data);

        await this.eloService.runTransaction(async tx => {
            await this.eloService.processMatch(
                input.matchId,
                input.isScrim,
                input.teamSize,
                input.rounds.map(r => ({
                    foreignId: r.roundId,
                    orangeScore: r.orangeScore,
                    orangeTeam: r.orangeTeam.map(t => ({foreignId: t.playerId, mvpr: t.mvpr})),
                    blueScore: r.blueScore,
                    blueTeam: r.blueTeam.map(t => ({foreignId: t.playerId, mvpr: t.mvpr})),
                })),
                tx,
            );
        });

        return true;
    }
}
