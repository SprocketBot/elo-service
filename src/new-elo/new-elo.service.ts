import {Injectable} from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type {Client} from "edgedb";
import type {Transaction} from "edgedb/dist/transaction";

import e from "../../dbschema/edgeql-js";
import type {SkillGroupBucket} from "../../dbschema/interfaces";
import {InjectClient} from "./edgedb-client.decorator";

@Injectable()
export class NewEloService {
    constructor(@InjectClient() private readonly client: Client) {}

    async runTransaction<T>(func: (tx: Transaction) => Promise<T>): Promise<T> {
        return new Promise((resolve, reject) => {
            return this.client.transaction(async tx => {
                await func(tx).then(resolve).catch(reject);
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
                startValues: startValues,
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

    async processSalaries(gameForeignId: number, organizationForeignId: number, _doRankouts: boolean): Promise<void> {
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

        for (const sg of skillGroups) {
            console.log(sg);
        }
    }
}
