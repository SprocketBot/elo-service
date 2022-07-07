import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { EloService } from './elo.service';
import { EloController } from './elo.controller';

@Module({
  imports: [
    DatabaseModule,
  ],
  providers: [
    EloService,
  ],
  controllers: [
    EloController,
  ]
})
export class EloModule {}
