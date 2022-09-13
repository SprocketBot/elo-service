import {ConfigModule} from "@nestjs/config";
import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";

import {DatabaseService} from "./database.service";
import {PlayerEloRepository} from "./repositories/playerElo.repository";

describe("DatabaseService", () => {
    let service: DatabaseService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            imports: [
                PlayerEloRepository,
                ConfigModule.forRoot(),
            ],
            providers: [DatabaseService, PlayerEloRepository],
        }).compile();

        service = module.get<DatabaseService>(DatabaseService);
    });

    it("should be defined", () => {
        expect(service).toBeDefined();
    });

    // it('Player id 2 has 1450 elo', async () => {
    //   expect(await service.getEloByPlayerId(2)).toBe(1450);
    // }, 10000)
});
