import {BullModule} from "@nestjs/bull";
import {Module} from "@nestjs/common";

import {EloConnectorConsumer} from "./elo-connector.consumer";
import {EloConnectorService} from "./elo-connector.service";
import {EloBullQueue} from "./elo-connector.types";

@Module({
    imports: [
        BullModule.forRoot({
            redis: {
                host: process.env.REDIS_HOST,
                port: 80,
                password: process.env.REDIS_PASSWORD,
                tls: {
                    host: process.env.REDIS_HOST,
                    servername: process.env.REDIS_SERVERNAME,
                },
            },
        }),
        BullModule.registerQueue({name: EloBullQueue}),
    ],
    providers: [
        EloConnectorService,
        EloConnectorConsumer,
    ],
    exports: [EloConnectorService],
})
export class EloConnectorModule {}
