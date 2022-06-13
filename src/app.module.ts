import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EloModule } from './elo/elo.module';

@Module({
  imports: [EloModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
