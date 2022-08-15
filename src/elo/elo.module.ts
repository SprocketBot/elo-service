import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { EloService } from './elo.service';
import { EloController } from './elo.controller';
import { BullModule} from "@nestjs/bull";

@Module({
  imports: [
    DatabaseModule,
    BullModule.forRoot({
            redis: {
                host: process.env.REDIS_HOST,
                port: 80,
                password: process.env.REDIS_PASSWORD,
                tls: true
                    ? {
                            host: process.env.REDIS_HOST,
                            servername: process.env.REDIS_SERVERNAME,
                        }
                    : undefined,
                keyPrefix: `${process.env.REDIS_PREFIX}:bull`,
            },
        }),
        BullModule.registerQueue({name: "elo"}),
  ],
  providers: [
    EloService,
  ],
  controllers: [
    EloController,
  ]
})
export class EloModule {}
