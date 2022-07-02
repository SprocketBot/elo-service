import { Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { PlayerEloRepository } from './repositories/playerElo.repository';
import { DatabaseController } from './database.controller';
import { DgraphModule } from '@paulm17/nestjs-dgraph';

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

