import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { PlayerEloRepository } from './repositories/playerElo.repository';
import { DatabaseController } from './database.controller';

@Module({
    imports: [
    ],
    providers: [
        DatabaseService,
        PlayerEloRepository,

    ],
    exports: [
        DatabaseService,
        PlayerEloRepository,
    ],
    controllers: [DatabaseController],
})
export class DatabaseModule {}

