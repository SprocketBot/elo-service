import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Controller('database')
export class DatabaseController {
    constructor(
        private readonly dbService: DatabaseService,
    ) {}

    @Get('/playerElo')
    async dbElo() {
        console.log('Starting api call');
        const result = await this.dbService.getEloByPlayerId(2);
        console.log('Returned from DB service');
        console.log(`Received ${result}`);
        return result;
    }

    @Get('/')
    actualHello() : string {
        return "Hello from the database!";
    }
}
