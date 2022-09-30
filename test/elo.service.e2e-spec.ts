import {ConfigService} from "@nestjs/config";
import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";
import type {Txn} from "dgraph-js";

import {CrudService} from "../src/database/crud/crud.service";
import {DatabaseService} from "../src/database/database.service";
import type {ManualSkillGroupChange} from "../src/elo-connector";
import {EloService} from "../src/elo/elo.service";
import {TestPayload1} from "../src/elo/elo.test-data";
import {SkillGroups} from "../src/elo/elo.types";

describe("EloService", () => {
    let crud: CrudService;
    let service: EloService;
    let dbService: DatabaseService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                EloService,
                DatabaseService,
                CrudService,
                ConfigService,
            ],
        }).compile();

        service = module.get<EloService>(EloService);
        dbService = module.get<DatabaseService>(DatabaseService);
        crud = module.get<CrudService>(CrudService);
    });

    // TODO: Figure out how to mock Bull for EloService

    it("This is an integration test", () => {
        expect(service).toBeDefined();
    });

    it("Run salaries", () => {
        expect(service.processSalaries(true)).toBeDefined();
    });

    it("Process a whole series", async () => {
        const txn = crud.getTransaction();
        const result = await service.calcNewElosForRound(TestPayload1.gameStats[0], TestPayload1.gameMode, true, txn)
        await txn.commit();
        expect(result).toStrictEqual([
            1506.5316455696202,
            1505.4683544303798,
            1494.75,
            1493.25,

        ]);
    });

    describe("processSeries", () => {
        it("Should be able to process a whole series without errors", async () => {
            expect(await service.processSeries(TestPayload1, undefined as unknown as Txn)).toBe("0");
        });
        it("Should get correct values for each round in a scrim", async () => {
            const calcNewElosForRound = jest.spyOn(service, "calcNewElosForRound");

            await service.processSeries(TestPayload1, undefined as unknown as Txn);
        });
    });

    it("Manually change a player's skillGroup", async () => {
        const input: ManualSkillGroupChange = {
            id: 1, skillGroup: SkillGroups.PREMIER, salary: 18.0,
        };
        await service.changeSkillGroup(input);

        const input2: ManualSkillGroupChange = {
            id: 1, skillGroup: SkillGroups.CHAMPION, salary: 13.0,
        }
        await service.changeSkillGroup(input2);

        const player = await dbService.getPlayerById(crud.getTransaction(), 1);
        console.log(player);
    });
});
