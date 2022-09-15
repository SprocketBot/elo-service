import {Module} from "@nestjs/common";

import {DgraphOrmModule} from "../dgraphorm/dgraphorm.module";
import {Player} from "./models/player.model";
import {TestController} from "./test.controller";
import {TestService} from "./test.service";

@Module({
    imports: [
        DgraphOrmModule.forRoot({
            useCloud: true,
            connectionUrl: "asd",
            connectionApiKey: "dsa",
            entities: [
                Player,
            ],
        }),
    ],
    providers: [TestService],
    controllers: [TestController],
})
export class TestModule {}
