import {Injectable} from "@nestjs/common";
import type {SalaryPayload} from "@sprocketbot/elo-connector";
import {sub} from "date-fns";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type {Client} from "edgedb";
import type {Transaction} from "edgedb/dist/transaction";
import {meanBy, now, sumBy} from "lodash";

import e from "../../dbschema/edgeql-js";
import type {SkillGroupBucket} from "../../dbschema/interfaces";
import {InjectClient} from "./edgedb-client.decorator";
import type {ForeignRoundSummary} from "./elo.types";
import {getBucketBySalaryElo, getPlayerElo, getSalaryElo, getWinProbability} from "./elo-helpers";

@Injectable()
export class EloService {
    constructor(@InjectClient() private readonly client: Client) {}

    async runTransaction<T>(func: (tx: Transaction) => Promise<T>): Promise<T> {
        return new Promise((resolve, reject) => {
            return this.client.transaction(async tx => {
                await func(tx)
                    .then(resolve)
                    .catch(e => {
                        console.error(e);
                        return reject(e);
                    });
            });
        });
    }

    async importGame(foreignId: number): Promise<string> {
        const query = e.insert(e.Game, {foreignId});
        const result = await query.run(this.client);

        return result.id;
    }

    async importOrganization(foreignId: number): Promise<string> {
        const query = e.insert(e.Organization, {foreignId});
        const result = await query.run(this.client);

        return result.id;
    }

    async importSkillGroup(
        foreignId: number,
        ordinal: number,
        startValues: {up: number; down: number},
        gameForeignId: number,
        organizationForeignId: number,
        buckets: Omit<SkillGroupBucket, "id" | "skillGroup">[],
    ): Promise<string> {
        const result = await this.runTransaction(async tx => {
            const sgQuery = e.insert(e.SkillGroup, {
                foreignId: foreignId,
                ordinal: ordinal,
                startValues: {up: startValues.up, down: startValues.down},
                game: e.select(e.Game, () => ({filter_single: {foreignId: gameForeignId}})),
                organization: e.select(e.Organization, () => ({filter_single: {foreignId: organizationForeignId}})),
            });
            const sgResult = await sgQuery.run(tx);

            for (const bucket of buckets) {
                const bucketQuery = e.insert(e.SkillGroupBucket, {
                    ...bucket,
                    skillGroup: e.select(e.SkillGroup, () => ({
                        filter_single: {id: sgResult.id},
                    })),
                });

                await bucketQuery.run(tx);
            }

            return sgResult.id;
        });

        return result;
    }

    async importPlayer(
        foreignId: number,
        gameForeignId: number,
        organizationForeignId: number,
        skillGroupForeignId: number,
        salary: number,
    ): Promise<string> {
        const existingPlayer = await e.select(e.Player, () => ({filter_single: {foreignId}})).run(this.client);
        if (existingPlayer) throw new Error(`Player foreignId=${foreignId} already exists`);

        const result = await this.runTransaction(async tx => {
            const sgBucketsQuery = e.select(e.SkillGroupBucket, sgb => ({
                id: true,
                salary: true,
                minimum: true,
                filter: e.op(sgb.skillGroup.foreignId, "=", skillGroupForeignId),
            }));
            const sgBucketsResult = await sgBucketsQuery.run(tx);
            if (!sgBucketsResult.length) throw new Error("Found no skill group buckets");

            const buckets = sgBucketsResult.sort((a, b) => a.minimum - b.minimum);
            console.log(buckets, salary);
            const bucketIn = buckets.find(sgb => sgb.salary === salary);
            if (!bucketIn) throw new Error("Found no skill group bucket for salary");

            const bucketAbove = buckets[buckets.findIndex(sgb => sgb.id === bucketIn.id) + 1] as
                | typeof buckets[number]
                | undefined;
            const elo = bucketAbove ? (bucketIn.minimum + bucketAbove.minimum) / 2 : bucketIn.minimum;

            const playerQuery = e.insert(e.Player, {
                foreignId: foreignId,
                salary: salary,
                game: e.select(e.Game, () => ({filter_single: {foreignId: gameForeignId}})),
                organization: e.select(e.Organization, () => ({filter_single: {foreignId: organizationForeignId}})),
                skillGroup: e.select(e.SkillGroup, () => ({filter_single: {foreignId: skillGroupForeignId}})),
                elo: elo,
            });
            const playerResult = await playerQuery.run(tx);

            const eloQuery = e.insert(e.EloPoint, {
                elo: elo,
                timestamp: new Date(),
                player: e.select(e.Player, () => ({filter_single: {id: playerResult.id}})),
            });
            await eloQuery.run(tx);

            return playerResult.id;
        });

        return result;
    }

    async startNewChain(playerId: string, newElo: number, tx: Transaction): Promise<void> {
        await e.update(e.EloPoint, ep => ({
            filter: e.op(ep.player.id, "=", e.uuid(playerId)), // e.op(e.op(ep.player.id, "=", e.uuid(playerId)), "and", e.op(ep.invalidated, "!=", true)),
            set: {
                invalidated: true,
            }
        })).run(tx);
        await e.insert(e.EloPoint, {
            elo: newElo,
            timestamp: new Date(),
            player: e.select(e.Player, () => ({filter_single: {id: e.uuid(playerId)}})),
        }).run(tx);
    }

    async salariesByPlayerId(playerId: string, doRankouts: boolean): Promise<SalaryPayload> {
        return this.runTransaction(async tx => {
            const player = await e
                .select(e.Player, () => ({
                    id: true,
                    foreignId: true,
                    elo: true,
                    eloPoints: e.select(e.EloPoint, ep => ({
                        elo: true,
                        filter: e.op(
                            e.op(e.op(ep.player.id, "=", e.uuid(playerId)), "and", e.op(ep.invalidated, "!=", true)),
                            "and",
                            e.op(ep.timestamp, ">=", sub(now(), {weeks: 2})),
                        ),
                    })),
                    skillGroup: sg => ({
                        id: true,
                        ordinal: true,
                        foreignId: true,
                        game: {id: true},
                        organization: {id: true},
                        buckets: e.select(e.SkillGroupBucket, sgb => ({
                            minimum: true,
                            rankoutDirection: true,
                            rankoutForced: true,
                            salary: true,
                            filter: e.op(sgb.skillGroup.id, "=", sg.id),
                        })),
                    }),
                    filter_single: {id: playerId},
                }))
                .run(tx);

            if (!player) throw new Error("No player found");

            const salaryElo = getSalaryElo(player.elo, player.eloPoints);
            const bucket = getBucketBySalaryElo(salaryElo, player.skillGroup.buckets);
            const bucketWithSalary = getBucketBySalaryElo(salaryElo, player.skillGroup.buckets, true);
            if (!bucket || !bucketWithSalary) throw new Error("Found no bucket for player");

            if (doRankouts && bucket.rankoutDirection) {
                const sgDelta = bucket.rankoutDirection === "Up" ? 1 : -1;
                const nextSkillGroup = await e
                    .select(e.SkillGroup, sg => ({
                        id: true,
                        foreignId: true,
                        startValues: true,
                        buckets: e.select(e.SkillGroupBucket, sgb => ({
                            minimum: true,
                            rankoutDirection: true,
                            rankoutForced: true,
                            salary: true,
                            filter: e.op(sgb.skillGroup.id, "=", sg.id),
                        })),
                        filter_single: {
                            game: e.select(e.Game, () => ({filter_single: {id: e.uuid(player.skillGroup.game.id)}})),
                            organization: e.select(e.Organization, () => ({
                                filter_single: {id: e.uuid(player.skillGroup.organization.id)},
                            })),
                            ordinal: player.skillGroup.ordinal - sgDelta,
                        },
                    }))
                    .run(tx);
                if (!nextSkillGroup) throw new Error("There is no skill group above current");
                const rankoutBucket = getBucketBySalaryElo(
                    bucket.rankoutDirection === "Up" ? nextSkillGroup.startValues.up : nextSkillGroup.startValues.down,
                    nextSkillGroup.buckets,
                    true,
                );
                if (!rankoutBucket) throw new Error("No salary bucket");

                console.log(rankoutBucket);

                if (bucket.rankoutForced) {
                    const newElo = nextSkillGroup.startValues[
                        bucket.rankoutDirection === "Down" ? "down" : "up"
                    ];
                    await this.startNewChain(player.id, newElo, tx);
                    await e
                        .update(e.Player, () => ({
                            filter_single: {id: player.id},
                            set: {
                                salary: rankoutBucket.salary!,
                                skillGroup: e.select(e.SkillGroup, () => ({
                                    filter_single: {id: nextSkillGroup.id},
                                })),
                                elo: newElo,
                            },
                        }))
                        .run(tx);
                } else {
                    await e
                        .update(e.Player, () => ({
                            filter_single: {id: player.id},
                            set: {
                                salary: bucketWithSalary.salary!,
                            },
                        }))
                        .run(tx);
                }

                return {
                    playerId: player.foreignId,
                    skillGroupId: bucket.rankoutForced ? nextSkillGroup.foreignId : player.skillGroup.foreignId,
                    salary: bucket.rankoutForced ? rankoutBucket.salary! : bucketWithSalary.salary!,
                    rankout: {
                        skillGroupId: nextSkillGroup.foreignId,
                        salary: rankoutBucket.salary!,
                        forced: bucket.rankoutForced ?? false,
                    },
                };
            } else {
                await e
                    .update(e.Player, () => ({
                        filter_single: {id: player.id},
                        set: {
                            salary: bucketWithSalary.salary!,
                        },
                    }))
                    .run(tx);

                return {
                    playerId: player.foreignId,
                    skillGroupId: player.skillGroup.foreignId,
                    salary: bucketWithSalary.salary!,
                };
            }

            // TODO: Only call update when salary actually needs to be updated
            // TODO: Don't return a payload when no change?
        });
    }

    async salariesByPlayerForeignId(foreignId: number, doRankouts: boolean): Promise<SalaryPayload> {
        const player = await e
            .select(e.Player, () => ({
                id: true,
                filter_single: {foreignId},
            }))
            .run(this.client);
        if (!player) throw new Error("No player found");

        return this.salariesByPlayerId(player.id, doRankouts);
    }

    async salariesBySkillGroupId(skillGroupId: string, doRankouts: boolean): Promise<SalaryPayload[]> {
        const skillGroup = await e
            .select(e.SkillGroup, sg => ({
                players: e.select(e.Player, p => ({
                    filter: e.op(p.skillGroup.id, "=", sg.id),
                })),
                filter_single: {id: skillGroupId},
            }))
            .run(this.client);
        if (!skillGroup) throw new Error("No skill group found");

        return this.salariesBySkillGroup(skillGroup, doRankouts);
    }

    async salariesBySkillGroupForeignId(foreignId: number, doRankouts: boolean): Promise<SalaryPayload[]> {
        const skillGroup = await e
            .select(e.SkillGroup, sg => ({
                players: e.select(e.Player, p => ({
                    filter: e.op(p.skillGroup.id, "=", sg.id),
                })),
                filter_single: {foreignId},
            }))
            .run(this.client);
        if (!skillGroup) throw new Error("No skill group found");

        return this.salariesBySkillGroup(skillGroup, doRankouts);
    }

    async salariesBySkillGroup(
        skillGroup: {players: Array<{id: string}>},
        doRankouts: boolean,
    ): Promise<SalaryPayload[]> {
        const output: SalaryPayload[] = [];
        for (const player of skillGroup.players) {
            output.push(await this.salariesByPlayerId(player.id, doRankouts));
        }

        return output;
    }

    async salariesByGameAndOrganizationForeignId(
        gameForeignId: number,
        organizationForeignId: number,
        doRankouts: boolean,
    ): Promise<SalaryPayload[]> {
        const game = await e
            .select(e.Game, () => ({id: true, filter_single: {foreignId: gameForeignId}}))
            .run(this.client);
        const organization = await e
            .select(e.Organization, () => ({id: true, filter_single: {foreignId: organizationForeignId}}))
            .run(this.client);
        if (!game || !organization) throw new Error("Unable to find game or organization");

        const skillGroups = await e
            .select(e.SkillGroup, sg => ({
                players: e.select(e.Player, p => ({
                    filter: e.op(p.skillGroup.id, "=", sg.id),
                })),
                filter: e.op(
                    e.op(sg.game.id, "=", e.uuid(game.id)),
                    "and",
                    e.op(sg.organization.id, "=", e.uuid(organization.id)),
                ),
            }))
            .run(this.client);

        const output: SalaryPayload[][] = [];
        for (const sg of skillGroups) {
            output.push(await this.salariesBySkillGroup(sg, doRankouts));
        }

        return output.reduce((p, c) => p.concat(c), []);
    }

    async getEloByForeignId(foreignId: number, tx: Transaction): Promise<number> {
        const player = await e
            .select(e.Player, () => ({
                elo: true,
                filter_single: {foreignId},
            }))
            .run(tx);
        if (!player) throw new Error("Player not found");

        return player.elo;
    }

    async addEloPointByForeignId(foreignId: number, elo: number, tx: Transaction): Promise<string> {
        const player = await e
            .select(e.Player, p => ({
                id: true,
                elo: true,
                eloPoints: e.select(e.EloPoint, ep => ({
                    id: true,
                    elo: true,
                    next: {id: true},
                    filter: e.op(e.op(ep.player.id, "=", p.id), "and", e.op(ep.invalidated, "!=", true)),
                })),
                filter_single: {foreignId},
            }))
            .run(tx);

        if (!player) throw new Error("No player found");

        await e
            .update(e.Player, () => ({
                filter_single: {id: e.uuid(player.id)},
                set: {elo},
            }))
            .run(tx);

        let lastPoint: {id: string} | undefined;
        for (const point of player.eloPoints) {
            if (!point.next) {
                lastPoint = point;
            }
        }

        if (lastPoint) {
            const newPoint = await e
                .insert(e.EloPoint, {
                    player: e.select(e.Player, () => ({filter_single: {foreignId}})),
                    elo: elo,
                    timestamp: new Date(),
                    previous: e.select(e.EloPoint, () => ({filter_single: {id: lastPoint!.id}})), // It exists, trust
                })
                .run(tx);

            await e
                .update(e.EloPoint, () => ({
                    filter_single: {id: lastPoint!.id}, // It exists, trust
                    set: {
                        next: e.select(e.EloPoint, () => ({filter_single: {id: newPoint.id}})),
                    },
                }))
                .run(tx);

            return newPoint.id;
        } else {
            const newPoint = await e
                .insert(e.EloPoint, {
                    player: e.select(e.Player, () => ({filter_single: {foreignId}})),
                    elo: elo,
                    timestamp: new Date(),
                })
                .run(tx);

            return newPoint.id;
        }
    }

    async processRound(
        matchId: string,
        isScrim: boolean,
        teamSize: number,
        {foreignId, orangeScore, orangeTeam, blueScore, blueTeam}: ForeignRoundSummary,
        tx: Transaction,
    ): Promise<void> {
        const orangeData = await Promise.all(
            orangeTeam.map(async p => ({
                foreignId: p.foreignId,
                mvpr: p.foreignId,
                elo: await this.getEloByForeignId(p.foreignId, tx),
            })),
        );
        const blueData = await Promise.all(
            blueTeam.map(async p => ({
                foreignId: p.foreignId,
                mvpr: p.foreignId,
                elo: await this.getEloByForeignId(p.foreignId, tx),
            })),
        );

        const orangeAverageElo = meanBy(orangeData, p => p.elo);
        const blueAverageElo = meanBy(blueData, p => p.elo);
        const orangeSumMvpr = sumBy(orangeData, p => p.mvpr);
        const blueSumMvpr = sumBy(blueData, p => p.mvpr);
        const orangeWinProbability = getWinProbability(orangeAverageElo, blueAverageElo);
        const blueWinProbability = getWinProbability(blueAverageElo, orangeAverageElo);
        const goalDiff = orangeScore - blueScore;

        const eloIds: string[] = [];

        for (const player of orangeData) {
            eloIds.push(
                await this.addEloPointByForeignId(
                    player.foreignId,
                    getPlayerElo(
                        player.elo,
                        goalDiff,
                        teamSize,
                        orangeSumMvpr,
                        orangeWinProbability,
                        orangeScore > blueScore,
                        isScrim,
                    ),
                    tx,
                ),
            );
        }

        for (const player of blueData) {
            eloIds.push(
                await this.addEloPointByForeignId(
                    player.foreignId,
                    getPlayerElo(
                        player.elo,
                        goalDiff,
                        teamSize,
                        blueSumMvpr,
                        blueWinProbability,
                        blueScore > orangeScore,
                        isScrim,
                    ),
                    tx,
                ),
            );
        }

        await e
            .insert(e.Round, {
                foreignId: foreignId,
                match: e.select(e.Match, () => ({filter_single: {id: matchId}})),
                orangeTeam: e.select(e.Player, p => ({
                    filter: e.op(p.foreignId, "in", e.set(...orangeTeam.map(plr => e.int32(plr.foreignId)))),
                })),
                blueTeam: e.select(e.Player, p => ({
                    filter: e.op(p.foreignId, "in", e.set(...blueTeam.map(plr => e.int32(plr.foreignId)))),
                })),
                orangeScore: orangeScore,
                blueScore: blueScore,
                eloPoints: e.select(e.EloPoint, ep => ({
                    filter: e.op(ep.id, "in", e.set(...eloIds.map(u => e.uuid(u)))),
                })),
            })
            .run(tx);
    }

    async processMatch(
        foreignId: number,
        isScrim: boolean,
        teamSize: number,
        rounds: ForeignRoundSummary[],
        tx: Transaction,
    ): Promise<void> {
        const match = await e.insert(e.Match, {foreignId}).run(tx);

        for (const round of rounds) {
            await this.processRound(match.id, isScrim, teamSize, round, tx);
        }
    }
}
