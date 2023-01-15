import {BullModule} from "@nestjs/bull";
import type {DynamicModule} from "@nestjs/common";
import {Module} from "@nestjs/common";

import {ConnectorConsumer} from "./connector.consumer";
import {ConnectorService} from "./connector.service";
import {EloBullQueue} from "./connector.types";

export interface ConnectorModuleOptions {
    redis: {
        host: string;
        port: number;
        password: string;
    };
    prefix: string;
}

@Module({})
export class ConnectorModule {
    static forRoot(options: ConnectorModuleOptions): DynamicModule {
        return {
            global: true,
            module: ConnectorModule,
            imports: [
                BullModule.forRoot({
                    redis: {
                        host: options.redis.host,
                        port: options.redis.port,
                        password: options.redis.password,
                        tls: {
                            host: options.redis.host,
                            servername: options.redis.host,
                        },
                        keyPrefix: `${options.prefix}:bull`,
                    },
                    prefix: `${options.prefix}:bull`,
                }),
                BullModule.registerQueue({name: EloBullQueue}),
            ],
            providers: [ConnectorConsumer, ConnectorService],
            exports: [ConnectorService],
        };
    }
}
