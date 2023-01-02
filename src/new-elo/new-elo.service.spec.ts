import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import createClient, {Client} from "edgedb";

import e from "../../dbschema/edgeql-js";
import {NewEloService} from "./new-elo.service";
import {mockPlayerFactories, mockSkillGroups} from "./new-elo.service.spec.helpers";
import type {PlayerSalaryPayload} from "./new-elo.types";
import {EdgeDBClient} from "./new-elo.types";

describe("NewEloService", () => {
    let service: NewEloService;
    let select: jest.SpyInstance;
    let update: jest.SpyInstance;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                {
                    provide: EdgeDBClient,
                    useFactory: async (): Promise<Client> => {
                        return createClient();
                    },
                },
                NewEloService,
            ],
        }).compile();

        select = jest.spyOn(e, "select");
        update = jest.spyOn(e, "update");

        service = module.get<NewEloService>(NewEloService);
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
                const expected: PlayerSalaryPayload = {
                    playerId: 69,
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
