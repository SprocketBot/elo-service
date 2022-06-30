import { Module } from '@nestjs/common';
import { EloService } from './elo.service';

@Module({
  providers: [
    EloService,
  ]
})
export class EloModule {}
