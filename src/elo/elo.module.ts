import type {BullModuleOptions} from "@nestjs/bull";
import {BullModule} from "@nestjs/bull";
import {Logger, Module} from "@nestjs/common";
import {ConfigModule, ConfigService} from "@nestjs/config";
import {readFileSync} from "fs";

import {AnalyticsModule} from "../analytics";
import {CrudService} from "../database/crud/crud.service";
import {DatabaseModule} from "../database/database.module";
import {EloConnectorModule} from "../elo-connector/elo-connector.module";
import {EloConsumer} from "./elo.consumer";
import {EloService} from "./elo.service";

@Module({
    imports: [
        ConfigModule.forRoot({isGlobal: true}),
        DatabaseModule,
        AnalyticsModule,
        BullModule.forRootAsync({
            useFactory: async (configService: ConfigService): Promise<BullModuleOptions> => {
                const settings = {
                    redis: {
                        host: configService.get<string>("REDIS_HOST"),
                        port: parseInt(configService.get<string>("REDIS_PORT") ?? "6379"),
                        tls: configService.get<boolean>("REDIS_SECURE")
                            ? {
                                    host: configService.get<string>("REDIS_HOST"),
                                    servername: configService.get<string>("REDIS_HOST"),
                                }
                            : undefined,
                        keyPrefix: `${configService.get<string>("REDIS_PREFIX")}:bull`,
                    },
                    prefix: `${configService.get<string>("REDIS_PREFIX")}:bull`,
                };

                Logger.log({settings});
                return {
                    ...settings,
                    redis: {
                        ...settings.redis,
                        password: readFileSync("./secret/redis-password.txt").toString()
                            .trim(),
                    },
                };
            },
            inject: [ConfigService],
        }),
        BullModule.registerQueue({name: "elo"}),
        EloConnectorModule,
    ],
    providers: [
        EloService,
        EloConsumer,
        CrudService,
    ],
})
export class EloModule {}
