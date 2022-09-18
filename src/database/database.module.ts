import {Module} from "@nestjs/common";

import {DatabaseController} from "./database.controller";
import {DatabaseService} from "./database.service";
import {PlayerEloRepository} from "./repositories/playerElo.repository";

@Module({
    providers: [
        DatabaseService,
        PlayerEloRepository,
    ],
    exports: [
        DatabaseService,
        PlayerEloRepository,
    ],
    controllers: [DatabaseController],
})

export class DatabaseModule {}

