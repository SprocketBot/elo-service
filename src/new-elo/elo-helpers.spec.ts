import type {SkillGroupBucket} from "../../dbschema/interfaces";
import {getBucketBySalaryElo, getSalaryElo} from "./elo-helpers";

describe("Elo Helpers", () => {
    describe("Salary Elo", () => {
        it("Should calculate salary elo without elo points", () => {
            const actual = getSalaryElo(1500, []);
            const expected = 1500;

            expect(actual).toStrictEqual(expected);
        });

        it("Should calculate salary elo with elo points", () => {
            const actual = getSalaryElo(1500, [{elo: 1400}, {elo: 1600}]);
            const expected = 1500;

            expect(actual).toStrictEqual(expected);
        });
    });

    describe("Get Bucket by Salary Elo", () => {
        const buckets: Omit<SkillGroupBucket, "id" | "skillGroup">[] = [
            {minimum: 0, salary: 1, rankoutDirection: "Down", rankoutForced: true},
            {minimum: 1100, salary: 1, rankoutDirection: "Down", rankoutForced: false},
            {minimum: 1200, salary: 2},
            {minimum: 1400, salary: 3},
            {minimum: 1800, salary: 4, rankoutDirection: "Up", rankoutForced: false},
            {minimum: 2000, salary: 4, rankoutDirection: "Up", rankoutForced: true},
        ];

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(502, new Array(...buckets));
            const expected = buckets[0];

            expect(actual).toStrictEqual(expected);
        });

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(1512, new Array(...buckets));
            const expected = buckets[3];

            expect(actual).toStrictEqual(expected);
        });
    });
});
