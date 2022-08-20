import {BullModule} from "@nestjs/bull";
import {Module} from "@nestjs/common";

import {DatabaseModule} from "../database/database.module";
import {EloConnectorModule} from "../elo-connector/elo-connector.module";
import {EloController} from "./elo.controller";
import {EloService} from "./elo.service";

@Module({
    imports: [
        DatabaseModule,
        BullModule.forRoot({
            redis: {
                host: process.env.REDIS_HOST,
                port: 80,
                password: process.env.REDIS_PASSWORD,
                tls: {
                    host: process.env.REDIS_HOST,
                    servername: process.env.REDIS_SERVERNAME,
                },
                keyPrefix: `${process.env.REDIS_PREFIX}:bull`,
            },
        }),
        BullModule.registerQueue({name: "elo"}),
        EloConnectorModule,
    ],
    providers: [
        EloService,
    ],
    controllers: [
        EloController,
    ],
})
export class EloModule {}
