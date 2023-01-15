import {BullModule} from "@nestjs/bull";
import {Module} from "@nestjs/common";
import {ConnectorModule} from "@sprocketbot/elo-connector";
import type {Client} from "edgedb";
import createClient from "edgedb";

import {config} from "../utils/config";
import {EdgeDBClient} from "./edgedb-client.decorator";
import {EloConsumer} from "./elo.consumer";
import {EloController} from "./elo.controller";
import {EloService} from "./elo.service";

@Module({
    imports: [
        BullModule.forRoot({
            redis: {
                host: config.redis.host,
                port: config.redis.port,
                password: config.redis.password,
                tls: {
                    host: config.redis.host,
                    servername: config.redis.host,
                },
                keyPrefix: `${config.redis.prefix}:bull`,
            },
            prefix: `${config.redis.prefix}:bull`,
        }),
        ConnectorModule.forRoot({
            redis: {
                host: config.redis.host,
                port: config.redis.port,
                password: config.redis.password,
            },
            prefix: config.redis.prefix,
        }),
    ],
    providers: [
        {
            provide: EdgeDBClient,
            useFactory: async (): Promise<Client> => {
                return createClient();
            },
        },
        EloService,
        EloConsumer,
    ],
    controllers: [EloController],
})
export class EloModule {}
