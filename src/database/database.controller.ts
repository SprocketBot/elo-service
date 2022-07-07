import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Controller('database')
export class DatabaseController {
    constructor(
        private readonly dbService: DatabaseService,
    ) {}

    @Get('/eloTest')
    async doEloTest() {
        const result = await this.dbService.getEloByPlayerId(2);
        await this.dbService.setEloByPlayerId(2, 1450.0);
        return result;
    }

    @Get('/')
    actualHello() : string {
        return "Hello from the database!";
    }

    @Get('/seriesTest')
    async doSeriesTest(): Promise<void> {

    }

    @Get('/rankoutTest')
    async doRankoutTest(): Promise<void> {

    }
}
