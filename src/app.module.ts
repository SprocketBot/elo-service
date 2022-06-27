import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EloModule } from './elo/elo.module';
import { DatabaseService } from './database/database.service';

@Module({
  imports: [EloModule],
  controllers: [AppController],
  providers: [AppService, DatabaseService],
})
export class AppModule {}
