import {Controller, Get} from "@nestjs/common";

import {DatabaseService} from "./database.service";

@Controller("database")
export class DatabaseController {
    constructor(private readonly databaseService: DatabaseService) {}

    @Get("players")
    async players(): Promise<unknown> {
        return this.databaseService.getAllPlayers();
    }

    @Get("rounds")
    async rounds(): Promise<unknown> {
        return this.databaseService.getAllRounds();
    }
}
