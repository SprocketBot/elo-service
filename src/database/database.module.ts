import {Module} from "@nestjs/common";

import {DatabaseController} from "./database.controller";
import {DatabaseService} from "./database.service";
// PlayerElo repository shouldn't be here

@Module({
    providers: [
        DatabaseService,
    ],
    exports: [
        DatabaseService,
    ],
    controllers: [DatabaseController],
})

export class DatabaseModule {}

