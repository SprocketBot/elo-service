import { Controller, Get } from '@nestjs/common';
import { EloService } from './elo.service';
import { TestPayload1 } from './elo.test-data';

@Controller('elo')
export class EloController {
    constructor(
        private readonly eloService: EloService,
    ){}

    @Get('/seriesTest')
    async doSeriesTest(): Promise<void> {
        await this.eloService.processSeries(TestPayload1);
    }

    @Get('/rankoutTest')
    async doRankoutTest(): Promise<void> {
        await this.eloService.processSalaries(true);
    }

    @Get('/ncpTest')
    async testNCPs(): Promise<string> {
        await this.eloService.recalcNCPs([1], true);
        return "Successfully NCP'd round.";
    }
}
