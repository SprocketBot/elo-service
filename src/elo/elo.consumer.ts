import {Process, Processor} from "@nestjs/bull";
import {Logger} from "@nestjs/common";
import {Job} from "bull";
import {ERR_ABORTED} from "dgraph-js";

import {AnalyticsEndpoint, AnalyticsService} from "../analytics";
import {CrudService} from "../database/crud/crud.service";
import type {EloOutput} from "../elo-connector";
import {
    EloBullQueue, EloEndpoint, EloSchemas,
} from "../elo-connector";
import {EloService} from "./elo.service";

@Processor(EloBullQueue)
export class EloConsumer {
    private readonly logger = new Logger(EloConsumer.name);

    constructor(
        private readonly eloService: EloService,
        private readonly crudService: CrudService,
        private readonly analyticsService: AnalyticsService,
    ) {}

    @Process(EloEndpoint.CalculateSalaries)
    async runSalaries(job: Job): Promise<EloOutput<EloEndpoint.CalculateSalaries>> {
        const startTime = Date.now();
        const input = EloSchemas[EloEndpoint.CalculateSalaries].input.parse(job.data);

        this.logger.log(`Starting salary calculation job with doRankouts=${input.doRankouts}`);

        try {
            this.logger.log("Step 1: Parsing input and validating feature flags");

            this.logger.log("Step 2: Calling EloService.processSalaries()");
            const results = await this.eloService.processSalaries(input.doRankouts);

            const duration = Date.now() - startTime;
            const totalPlayers = results.reduce((sum, group) => sum + group.length, 0);
            const playersWithRankouts = results.reduce(
                (sum, group) => sum + group.filter(p => p.rankout).length,
                0
            );

            this.logger.log(`Step 3: Salary calculation completed successfully`);
            this.logger.log(
                `Job completed in ${duration}ms. ` +
                `Processed ${totalPlayers} players (${playersWithRankouts} with rankouts, ` +
                `${totalPlayers - playersWithRankouts} without rankouts)`
            );

            // Emit completion metrics
            void this.analyticsService.send(AnalyticsEndpoint.Analytics, {
                name: "salary_calculation_job",
                tags: [["status", "completed"]],
                booleans: [["do_rankouts", input.doRankouts]],
                ints: [
                    ["duration_ms", duration],
                    ["total_players", totalPlayers],
                    ["players_with_rankouts", playersWithRankouts],
                    ["players_without_rankouts", totalPlayers - playersWithRankouts],
                ],
            });

            return results;
        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.error(`Salary calculation job failed after ${duration}ms: ${(error as Error).message}`);
            this.logger.error((error as Error).stack);

            // Emit failure metrics
            void this.analyticsService.send(AnalyticsEndpoint.Analytics, {
                name: "salary_calculation_job",
                tags: [["status", "failed"]],
                strings: [["error_message", (error as Error).message]],
                ints: [["duration_ms", duration]],
            });

            throw error;
        }
    }

    @Process(EloEndpoint.CalculateEloForMatch)
    async runSeries(job: Job): Promise<EloOutput<EloEndpoint.CalculateEloForMatch>> {
        const input = EloSchemas[EloEndpoint.CalculateEloForMatch].input.parse(job.data);
        this.logger.verbose(`Processing series with data: ${JSON.stringify(input)}`);

        const runJob = async (i: number = 0): Promise<void> => {
            try {
                const txn = this.crudService.getTransaction();
                await this.eloService.processSeries(input, txn);
                await txn.commit();
            } catch (e) {
                if (e === ERR_ABORTED) {
                    if (i < 5) {
                        await new Promise<void>(r => { setTimeout(r, Math.pow(2, i) * 500) });
                        return runJob(i + 1);
                    }
                    throw new Error("Transaction failed 5 times");
                } else {
                    throw e;
                }
            }

            return undefined;
        };

        await runJob();
        this.logger.verbose("Series processed successfully");

        return {};
    }

    @Process(EloEndpoint.CalculateEloForNcp)
    async runNCPs(job: Job): Promise<EloOutput<EloEndpoint.CalculateEloForNcp>> {
        const input = EloSchemas[EloEndpoint.CalculateEloForNcp].input.parse(job.data);
        this.logger.verbose(`Running NCP job from core with inputs: ${JSON.stringify(input)}`);

        await this.eloService.recalcNCPs(input.roundIds, input.isNcp);
        return {};
    }

    @Process(EloEndpoint.AddNewPlayers)
    async addPlayers(job: Job): Promise<EloOutput<EloEndpoint.AddNewPlayers>> {
        const input = EloSchemas[EloEndpoint.AddNewPlayers].input.parse(job.data);
        this.logger.verbose(`Adding New Players to ELODB with inputs: ${JSON.stringify(input)}`);

        await this.eloService.addPlayers(input);
        return {};
    }

    @Process(EloEndpoint.AddPlayerBySalary)
    async addPlayerBySalary(job: Job): Promise<EloOutput<EloEndpoint.AddPlayerBySalary>> {
        const input = EloSchemas[EloEndpoint.AddPlayerBySalary].input.parse(job.data);
        this.logger.verbose(`Adding New Players to ELODB with inputs: ${JSON.stringify(input)}`);

        await this.eloService.addPlayerBySalary(input);
        return {};
    }

    @Process(EloEndpoint.SGChange)
    async changeSkillGroup(job: Job): Promise<EloOutput<EloEndpoint.SGChange>> {
        const input = EloSchemas[EloEndpoint.SGChange].input.parse(job.data);
        this.logger.verbose(`Changing skill group for player. Inputs: ${JSON.stringify(input)}`);

        await this.eloService.changeSkillGroup(input);
        return {};
    }
    
    @Process(EloEndpoint.EloChange)
    async changePlayerElo(job: Job): Promise<EloOutput<EloEndpoint.EloChange>> {
        const input = EloSchemas[EloEndpoint.EloChange].input.parse(job.data);
        this.logger.verbose(`Changing elo and salary for player. Inputs: ${JSON.stringify(input)}`);

        await this.eloService.changeEloAndSalary(input);
        return {};
    }
}
