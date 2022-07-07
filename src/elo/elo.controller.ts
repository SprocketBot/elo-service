import { Controller, Get } from '@nestjs/common';
import { EloService } from './elo.service';

@Controller('elo')
export class EloController {
    constructor(
        private readonly eloService: EloService,
    ){}

    @Get('/seriesTest')
    async doSeriesTest(): Promise<void> {

    }

    @Get('/rankoutTest')
    async doRankoutTest(): Promise<void> {

    }
}
