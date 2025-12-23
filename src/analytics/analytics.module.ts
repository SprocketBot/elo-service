import {Module} from "@nestjs/common";
import {ClientsModule, Transport} from "@nestjs/microservices";
import {ConfigModule, ConfigService} from "@nestjs/config";

import {AnalyticsService} from "./analytics.service";

@Module({
    imports: [
        ConfigModule,
        ClientsModule.registerAsync([
            {
                name: "ANALYTICS_CLIENT",
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.RMQ,
                    options: {
                        urls: [configService.get<string>("TRANSPORT_URL", "amqp://localhost:5672")],
                        queue: configService.get<string>("TRANSPORT_ANALYTICS_QUEUE", "analytics"),
                        queueOptions: {
                            durable: true,
                        },
                        socketOptions: {
                            heartbeat: 120,
                        },
                    },
                }),
                inject: [ConfigService],
            },
        ]),
    ],
    providers: [AnalyticsService],
    exports: [AnalyticsService],
})
export class AnalyticsModule {}
