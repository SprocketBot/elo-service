import { ConfigService } from "@nestjs/config";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import { Txn } from "dgraph-js";

import { CrudService } from "../database/crud/crud.service";
import { DatabaseService } from "../database/database.service";
import { EloService } from "../elo/elo.service";
import { TestPayload1 } from "../elo/elo.test-data";
import { SkillGroups } from "../elo/elo.types";
import type { ManualSkillGroupChange } from "../elo-connector";

describe("EloService", () => {
    let crud: CrudService;
    let service: EloService;
    let dbService: DatabaseService;

    const nigelsId = 2942;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                EloService,
                DatabaseService,
                CrudService,
                ConfigService,
                {
                    provide: "ANALYTICS_CLIENT",
                    useValue: {
                        send: jest.fn(() => ({ pipe: jest.fn(() => ({ toPromise: jest.fn() })) })),
                    },
                },
            ],
        }).compile();

        service = module.get<EloService>(EloService);
        dbService = module.get<DatabaseService>(DatabaseService);
        crud = module.get<CrudService>(CrudService);
    });

    it("This is an integration test", () => {
        expect(service).toBeDefined();
    });

    it("Run salaries", () => {
        expect(service.processSalaries(true)).toBeDefined();
    });

    it("Database connectivity should be live", async () => {
        const txn = crud.getTransaction();
        const result = await dbService.getPlayerById(txn, nigelsId);
        await txn.commit();
        expect(result["Player.salary"]).toBe(13.5);
    });

    it("We should get back all players", async () => {
        const txn = crud.getTransaction();
        const result = await dbService.getAllPlayers(txn);
        await txn.commit();
        expect(result).toBeTruthy();
    });

    it("Process a single match", async () => {
        const txn = crud.getTransaction();
        const result = await service.calcNewElosForRound(TestPayload1.gameStats[0], TestPayload1.gameMode, true, txn);
        await txn.commit();
        expect(result).toStrictEqual([
            1450.602758817361,
            1541.5688945447675,
            1450.2287783415686,
            1306.3064222963026,
        ]);
    });

    describe("processSeries", () => {
        it("Should get reasonable results from processing a series", async () => {
            const ids = [2942, 2012, 2633, 2231];
            const txn = crud.getTransaction();

            const elos: number[][] = [];

            for (const id of ids) {
                elos.push([id, await dbService.getEloByPlayerId(txn, id)]);
            }

            const result = await service.processSeries(TestPayload1, txn);
            const nigelsElo = await dbService.getEloByPlayerId(txn, nigelsId);

            for (const e of elos) {
                await dbService.setEloByPlayerId(txn, e[0], e[1]);
            }
            const nigelsElo2 = await dbService.getEloByPlayerId(txn, nigelsId);

            await txn.commit();

            expect(result).toBeTruthy();
            expect(nigelsElo).toBe(1459.263883); // Elo after series
            expect(nigelsElo2).toBe(elos[0][1]); // Elo before series

        });
    });

    it("Manually change a player's skillGroup", async () => {
        const input: ManualSkillGroupChange = {
            id: nigelsId, skillGroup: SkillGroups.PREMIER, salary: 18.0,
        };
        await service.changeSkillGroup(input);

        const input2: ManualSkillGroupChange = {
            id: nigelsId, skillGroup: SkillGroups.CHAMPION, salary: 14.0,
        };
        await service.changeSkillGroup(input2);

        const txn = crud.getTransaction();
        const player = await dbService.getPlayerById(txn, nigelsId);
        await txn.commit();
        expect(player["Player.skillGroup"]).toBe(3);
    });

    it("NCP a series", async () => {
        await service.recalcNCPs([1, 2, 3], true);

        const txn = crud.getTransaction();
        const nigelsElo = await dbService.getEloByPlayerId(txn, nigelsId);
        await txn.commit();
        expect(nigelsElo).toBe(1475);
    });
});
