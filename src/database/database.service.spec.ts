import {ConfigModule} from "@nestjs/config";
import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";
import { CrudService } from "./crud/crud.service";

import {DatabaseService} from "./database.service";

describe("DatabaseService", () => {
    let service: DatabaseService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            imports: [
                ConfigModule.forRoot(),
            ],
            providers: [CrudService, DatabaseService],
        }).compile();

        service = module.get<DatabaseService>(DatabaseService);
    });

    it("should be defined", () => {
        expect(service).toBeDefined();
    });

    // it("Player id 2 has 1450 elo", async () => {
    //     expect(await service.getEloByPlayerId(2)).toBe(1450);
    // }, 10000);
});
