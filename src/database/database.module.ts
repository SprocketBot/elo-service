import {Module} from "@nestjs/common";

import {CrudService} from "./crud/crud.service";
import {DatabaseController} from "./database.controller";
import {DatabaseService, NewDatabaseService} from "./database.service";
// PlayerElo repository shouldn't be here

@Module({
    providers: [
        DatabaseService,
        NewDatabaseService,
        CrudService,
    ],
    exports: [
        DatabaseService,
    ],
    controllers: [DatabaseController],
})

export class DatabaseModule {}

