import {Controller, Get} from "@nestjs/common";

import {AppService} from "./app.service";
import {DatabaseService} from "./database/database.service";

@Controller()
export class AppController {
    constructor(
        private readonly appService: AppService,
        private readonly dbService: DatabaseService,
    ) {}

    @Get()
    getHello2(): string {
        return "Hello world!";
    }
}
