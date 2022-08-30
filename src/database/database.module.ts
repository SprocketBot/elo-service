import {Module} from "@nestjs/common";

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
})

export class DatabaseModule {}

