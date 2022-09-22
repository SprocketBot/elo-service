import {ConfigService} from "@nestjs/config";
import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";
import type {Txn} from "dgraph-js";

import {CrudService} from "../database/crud/crud.service";
import {DatabaseService} from "../database/database.service";
import {MockDatabaseService} from "../database/mock.database.service";
import type {ManualSkillGroupChange} from "../elo-connector";
import {EloService} from "./elo.service";
import {TestPayload1} from "./elo.test-data";
import {SkillGroups} from "./elo.types";

describe("EloService", () => {
    let service: EloService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                EloService,
                {
                    provide: DatabaseService,
                    useClass: MockDatabaseService,
                },
                CrudService,
                ConfigService,
            ],
        }).compile();

        service = module.get<EloService>(EloService);
        const crud = module.get<CrudService>(CrudService);
    });

    // TODO: Figure out how to mock Bull for EloService

    it("should be defined", () => {
        expect(service).toBeDefined();
    });

    it("Win Probabilty Test 1", () => {
        expect(service.probabilityOfWin(1500, 1500)).toBe(0.5);
    });

    it("Win Probability Test 2", () => {
        expect(service.probabilityOfWin(1500, 1200)).toBe(0.8490204427886767);
    });

    it("Win Probability Test 3", () => {
        expect(service.probabilityOfWin(1200, 1500)).toBe(0.15097955721132328);
    });

    it("Win Probability Test 4", () => {

        const generateElo = (): number => Math.floor((Math.random() * (1500)) + 500);

        expect(service.probabilityOfWin(generateElo(), generateElo())).toBeLessThanOrEqual(1.0);
        expect(service.probabilityOfWin(generateElo(), generateElo())).toBeGreaterThanOrEqual(0.0);
    });

    it("kFactors Test 1", () => {
        expect(service.getKFactors(false)).toBe(12);
    });

    it("kFactors Test 2", () => {
        expect(service.getKFactors(true)).toBe(6);
    });

    it("fGD Test 1", () => {
        expect(service.fGD(0)).toStrictEqual(0.0);
    });

    it("fGD Test 2", () => {
        expect(service.fGD(1)).toStrictEqual(1.0);
    });

    it("fGD Test 3", () => {
        expect(service.fGD(3)).toStrictEqual(1.4771212547196624);
    });

    it("Elo Calc Test 1", () => {
        const payload = {
            oldElo: 1200.0,
            goalDiff: 2,
            numPlayers: 3,
            mvpr: 0.4,
            winProb: 0.45,
            isWin: true,
            isScrim: false,
        };

        expect(service.newPlayerElo(payload)).toBe(1227.4777535084233);
    });

    it("Elo Calc Test 2", () => {
        const payload = {
            oldElo: 1200.0,
            goalDiff: 2,
            numPlayers: 3,
            mvpr: 0.25,
            winProb: 0.45,
            isWin: false,
            isScrim: true,
        };

        expect(service.newPlayerElo(payload)).toBe(1188.5834617880485);
    });

    it("Run salaries", () => {
        expect(service.processSalaries(true)).toBeDefined();
    });

    // describe("calcNewElosForRound", async () => {
    //     const calcNewElos = jest.spyOn(service, "calcNewElosForRound");
    //     await service.processSeries();
    // });

    describe("processSeries", () => {
        it("Should be able to process a whole series without errors", async () => {
            expect(await service.processSeries(TestPayload1, undefined as unknown as Txn)).toBe("0");
        });
        it("Should get correct values for each round in a scrim", async () => {
            const calcNewElosForRound = jest.spyOn(service, "calcNewElosForRound");

            await service.processSeries(TestPayload1, undefined as unknown as Txn);

            // Game 1 Results
            expect(calcNewElosForRound).toHaveNthReturnedWith(0, [
                0, // Orange 1 (Nigel)
                0, // Orange 2 (Shuckle)
                0, // Blue 1 (HyperCoder)
                0, // Blue 2 (CodeRedJack)
            ]);
            // Game 2 Results
            expect(calcNewElosForRound).toHaveNthReturnedWith(0, [
                0, // Orange 1 (Nigel)
                0, // Orange 2 (Shuckle)
                0, // Blue 1 (HyperCoder)
                0, // Blue 2 (CodeRedJack)
            ]);
            // Game 3 Results
            expect(calcNewElosForRound).toHaveNthReturnedWith(0, [
                0, // Orange 1 (Nigel)
                0, // Orange 2 (Shuckle)
                0, // Blue 1 (HyperCoder)
                0, // Blue 2 (CodeRedJack)
            ]);
            calcNewElosForRound.mockRestore();
        });
    });

    it("Manually change a player's skillGroup", async () => {
        const input: ManualSkillGroupChange = {
            id: 1, skillGroup: SkillGroups.PREMIER, salary: 18.0,
        };
        await service.changeSkillGroup(input);
    });
});
