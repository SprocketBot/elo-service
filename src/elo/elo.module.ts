import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/database/database.module';
import { EloService } from './elo.service';

@Module({
  imports: [
    DatabaseModule,
  ],
  providers: [
    EloService,
  ]
})
export class EloModule {}
