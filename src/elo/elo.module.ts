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
                host: "redis.dev.spr.ocket.cloud",
                port: 80,
                password: "OPoJ9K8tMOCoCBsdNZynTy9v2WdtdM2h2ks8TXoYdehWwtDiKYn7ZSakuQcUVTZq",
                tls: true
                    ? {
                            host: "redis.dev.spr.ocket.cloud",
                            servername: "redis.dev.spr.ocket.cloud",
                        }
                    : undefined,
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
