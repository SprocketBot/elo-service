import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EloModule } from './elo/elo.module';
import { DatabaseService } from './database/database.service';
import { DatabaseRegistry, DrivineModule, DrivineModuleOptions } from '@liberation-data/drivine';
import { PlayerEloRepository } from './database/repositories/playerElo.repository';

@Module({
  imports: [
    EloModule,
    DrivineModule.withOptions(<DrivineModuleOptions>{
      connectionProviders: [DatabaseRegistry.buildOrResolveFromEnv()]
    }),
    PlayerEloRepository
  ],
  controllers: [AppController],
  providers: [AppService, DatabaseService],
})
export class AppModule {}
