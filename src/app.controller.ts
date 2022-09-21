import {Controller, Get} from "@nestjs/common";

import {AppService} from "./app.service";
import {OldDatabaseService} from "./database/database.service";

@Controller()
export class AppController {
    constructor(
        private readonly appService: AppService,
        private readonly dbService: OldDatabaseService,
    ) {}

    @Get()
    getHello2(): string {
        return "Hello world!";
    }
}
