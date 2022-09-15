import {Module} from "@nestjs/common";

import {Player} from "./models/player.model";
import {OrmController} from "./orm.controller";
import {OrmService} from "./orm.service";

@Module({
    providers: [OrmService, Player],
    controllers: [OrmController],
})
export class OrmModule {}
