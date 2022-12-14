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
                func(tx).then(resolve).catch(reject);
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
        salary: number,
        gameForeignId: number,
        organizationForeignId: number,
    ): Promise<string> {
        const result = await this.runTransaction(async tx => {
            const sgBucketsQuery = e.select(e.SkillGroupBucket, sgb => ({
                id: true,
                salary: true,
                minimum: true,
                filter: e.op(
                    e.op(sgb.skillGroup.game.foreignId, "=", gameForeignId),
                    "and",
                    e.op(sgb.skillGroup.organization.foreignId, "=", organizationForeignId),
                ),
            }));
            const sgBucketsResult = await sgBucketsQuery.run(tx);
            if (!sgBucketsResult.length) throw new Error("Found no skill group buckets");

            const buckets = sgBucketsResult.sort((a, b) => b.minimum - a.minimum);
            const bucketIn = buckets.find(sgb => sgb.salary === salary);
            if (!bucketIn) throw new Error("Found no skill group bucket for salary");

            const bucketAbove = buckets[buckets.findIndex(sgb => sgb.id === bucketIn.id) + 1] as
                | typeof buckets[number]
                | undefined;
            const elo = bucketAbove ? (bucketIn.minimum + bucketAbove.minimum) / 2 : bucketIn.minimum;

            const query = e.insert(e.Player, {
                foreignId: foreignId,
                salary: salary,
                game: e.select(e.Game, () => ({filter_single: {foreignId: gameForeignId}})),
                organization: e.select(e.Organization, () => ({filter_single: {foreignId: organizationForeignId}})),
                elo: elo,
            });
            const result = await query.run(tx);

            return result.id;
        });

        return result;
    }
}
