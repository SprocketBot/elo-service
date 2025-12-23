import type {BullModuleOptions} from "@nestjs/bull";
import {BullModule} from "@nestjs/bull";
import {Module} from "@nestjs/common";
import {ConfigModule, ConfigService} from "@nestjs/config";
import {readFileSync} from "fs";

import {AnalyticsModule} from "../analytics";
import {EloConnectorConsumer} from "./elo-connector.consumer";
import {EloConnectorService} from "./elo-connector.service";
import {EloBullQueue} from "./elo-connector.types";

@Module({
    imports: [
        ConfigModule.forRoot({isGlobal: true}),
        AnalyticsModule,
        BullModule.forRootAsync({
            useFactory: async (configService: ConfigService): Promise<BullModuleOptions> => ({
                redis: {
                    host: configService.get<string>("REDIS_HOST"),
                    port: 80,
                    password: readFileSync("./secret/redis-password.txt").toString()
                        .trim(),
                    tls: {
                        host: configService.get<string>("REDIS_HOST"),
                        servername: configService.get<string>("REDIS_HOST"),
                    },
                    keyPrefix: `${configService.get<string>("REDIS_PREFIX")}:bull`,
                },
                prefix: `${configService.get<string>("REDIS_PREFIX")}:bull`,
            }),
            inject: [ConfigService],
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
