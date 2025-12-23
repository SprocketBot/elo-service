import {
    OnGlobalQueueCompleted, OnGlobalQueueFailed, Processor,
} from "@nestjs/bull";
import {Logger} from "@nestjs/common";
import {JobId} from "bull";

import {AnalyticsEndpoint, AnalyticsService} from "../analytics";
import {EloConnectorService} from "./elo-connector.service";
import type {SalaryPayloadItem} from "./schemas/CalculateSalaries.schema";
import {EloBullQueue, EloEndpoint, EloSchemas} from "./elo-connector.types";

@Processor(EloBullQueue)
export class EloConnectorConsumer {
    private readonly logger = new Logger(EloConnectorConsumer.name);

    constructor(
        private readonly eloConnectorService: EloConnectorService,
        private readonly analyticsService: AnalyticsService,
    ) {}

    @OnGlobalQueueCompleted()
    async onCompleted(job: JobId, result: string): Promise<void> {
        const listener = this.eloConnectorService.getJobListener(job);
        if (!listener) return;

        this.logger.log(`Job ${job} for endpoint ${listener.endpoint} completed`);

        try {
            const data = EloSchemas[listener.endpoint].output.parse(JSON.parse(result));

            // Log summary for CalculateSalaries endpoint
            if (listener.endpoint === EloEndpoint.CalculateSalaries) {
                const salaryData = data as SalaryPayloadItem[][];
                const totalPlayers = salaryData.reduce((sum: number, group: SalaryPayloadItem[]) => sum + group.length, 0);
                const playersWithRankouts = salaryData.reduce(
                    (sum: number, group: SalaryPayloadItem[]) => sum + group.filter((p) => p.rankout).length,
                    0
                );
                this.logger.log(
                    `CalculateSalaries job completed: ${totalPlayers} players processed, ` +
                    `${playersWithRankouts} with rankouts, ${totalPlayers - playersWithRankouts} without rankouts`
                );
            }

            // Emit success metric
            void this.analyticsService.send(AnalyticsEndpoint.Analytics, {
                name: "elo_job_completed",
                tags: [
                    ["job_id", String(job)],
                    ["endpoint", listener.endpoint],
                    ["status", "success"],
                ],
            });

            await listener.success(data);
        } catch (e) {
            this.logger.error(`Job ${job} parsing/processing failed: ${(e as Error).message}`);
            this.logger.error((e as Error).stack);

            // Emit parsing error metric
            void this.analyticsService.send(AnalyticsEndpoint.Analytics, {
                name: "elo_job_completed",
                tags: [
                    ["job_id", String(job)],
                    ["endpoint", listener.endpoint],
                    ["status", "parsing_error"],
                ],
                strings: [["error_message", (e as Error).message]],
            });

            if (e instanceof Error) {
                await listener.failure(e);
            } else {
                await listener.failure(new Error(JSON.stringify(e)));
            }
        }
    }

    @OnGlobalQueueFailed()
    async onFailed(job: JobId, e: Error): Promise<void> {
        const listener = this.eloConnectorService.getJobListener(job);
        if (!listener) return;

        this.logger.error(`Job ${job} for endpoint ${listener.endpoint} failed: ${e.message}`);
        this.logger.error(e.stack);

        // Emit failure metric
        void this.analyticsService.send(AnalyticsEndpoint.Analytics, {
            name: "elo_job_completed",
            tags: [
                ["job_id", String(job)],
                ["endpoint", listener.endpoint],
                ["status", "job_failed"],
            ],
            strings: [["error_message", e.message]],
        });

        await listener.failure(e);
    }
}
