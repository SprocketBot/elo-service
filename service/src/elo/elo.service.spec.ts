import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";
import type {SalaryPayload} from "@sprocketbot/elo-connector";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import createClient, {Client} from "edgedb";

import e from "../../dbschema/edgeql-js";
import {EdgeDBClient} from "./edgedb-client.decorator";
import {EloService} from "./elo.service";
import {mockPlayerFactories, mockSkillGroups} from "./elo.service.spec.helpers";

describe("NewEloService", () => {
    let service: EloService;
    let select: jest.SpyInstance;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                {
                    provide: EdgeDBClient,
                    useFactory: async (): Promise<Client> => {
                        return createClient();
                    },
                },
                EloService,
            ],
        }).compile();

        select = jest.spyOn(e, "select");

        service = module.get<EloService>(EloService);
    });

    describe("Salaries by Player Id", () => {
        describe("Rankouts Disabled", () => {
            it("Salary=5, No RO", async () => {
                const player = mockPlayerFactories.hyper(
                    869,
                    [{elo: 800}, {elo: 900}, {elo: 1000}],
                    mockSkillGroups.champion,
                );

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                const actual = await service.salariesByPlayerId(player.id, false);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 5,
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=5, No RO", async () => {
                const player = mockPlayerFactories.hyper(1180, [{elo: 1169}, {elo: 1242}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                const actual = await service.salariesByPlayerId(player.id, false);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 5,
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=6, No RO", async () => {
                const player = mockPlayerFactories.hyper(1190, [{elo: 1169}, {elo: 1242}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                const actual = await service.salariesByPlayerId(player.id, false);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 6,
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=8, No RO", async () => {
                const player = mockPlayerFactories.hyper(1869, [{elo: 1800}, {elo: 1900}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                const actual = await service.salariesByPlayerId(player.id, false);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 8,
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=8, No RO", async () => {
                const player = mockPlayerFactories.hyper(1969, [{elo: 1963}, {elo: 2069}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                const actual = await service.salariesByPlayerId(player.id, false);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 8,
                };

                expect(actual).toStrictEqual(expected);
            });
        });

        describe("Rankouts Enabled", () => {
            it("Salary=5, Forced RO", async () => {
                const player = mockPlayerFactories.hyper(
                    869,
                    [{elo: 800}, {elo: 900}, {elo: 1000}],
                    mockSkillGroups.champion,
                );

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => mockSkillGroups.academy),
                }));

                const actual = await service.salariesByPlayerId(player.id, true);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.academy.foreignId,
                    salary: 4,
                    rankout: {
                        salary: 4,
                        skillGroupId: 4,
                        forced: true,
                    },
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=5, Optional RO", async () => {
                const player = mockPlayerFactories.hyper(1180, [{elo: 1169}, {elo: 1242}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => mockSkillGroups.academy),
                }));

                const actual = await service.salariesByPlayerId(player.id, true);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 5,
                    rankout: {
                        salary: 4,
                        skillGroupId: 4,
                        forced: false,
                    },
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=6, No RO", async () => {
                const player = mockPlayerFactories.hyper(1190, [{elo: 1169}, {elo: 1242}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                const actual = await service.salariesByPlayerId(player.id, true);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 6,
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=8, Optional RO", async () => {
                const player = mockPlayerFactories.hyper(1869, [{elo: 1800}, {elo: 1900}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => mockSkillGroups.master),
                }));

                const actual = await service.salariesByPlayerId(player.id, true);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.champion.foreignId,
                    salary: 8,
                    rankout: {
                        salary: 9,
                        skillGroupId: 2,
                        forced: false,
                    },
                };

                expect(actual).toStrictEqual(expected);
            });

            it("Salary=8, Forced RO", async () => {
                const player = mockPlayerFactories.hyper(1969, [{elo: 1963}, {elo: 2069}], mockSkillGroups.champion);

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => player),
                }));

                select.mockImplementationOnce(() => ({
                    run: jest.fn().mockImplementationOnce(() => mockSkillGroups.master),
                }));

                const actual = await service.salariesByPlayerId(player.id, true);
                const expected: SalaryPayload = {
                    playerId: 69,
                    skillGroupId: mockSkillGroups.master.foreignId,
                    salary: 9,
                    rankout: {
                        salary: 9,
                        skillGroupId: 2,
                        forced: true,
                    },
                };

                expect(actual).toStrictEqual(expected);
            });
        });
    });
});
