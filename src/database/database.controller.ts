import {Controller, Get} from "@nestjs/common";

import {DatabaseService} from "./database.service";

@Controller("database")
export class DatabaseController {
    constructor(private readonly databaseService: DatabaseService) {}

    @Get("players")
    async players(): Promise<unknown> {
        return this.databaseService.getAllPlayers();
    }

    @Get("elo")
    async elo(): Promise<unknown> {
        return this.databaseService.getAllEloData();
    }

    @Get("rounds")
    async rounds(): Promise<unknown> {
        return this.databaseService.getAllRounds();
    }

    @Get("roundelo")
    async roundelo(): Promise<unknown> {
        return this.databaseService.getRoundElo();
    }
}
