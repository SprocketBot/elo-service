import type {SkillGroupBucket} from "../../dbschema/interfaces";
import {
    getBucketBySalaryElo,
    getGoalDifferentialFactor,
    getKFactor,
    getPlayerElo,
    getSalaryElo,
    getWinProbability,
} from "./elo-helpers";

describe("Elo Helpers", () => {
    describe("Win Probability", () => {
        const generateElo = (): number => Math.floor(Math.random() * 1500 + 500);

        it("Win Probabilty of 1500 vs 1500", () => {
            const actual = getWinProbability(1500, 1500);
            const expected = 0.5;

            expect(actual).toBe(expected);
        });

        it("Win Probability of 1500 vs 1200", () => {
            const actual = getWinProbability(1500, 1200);
            const expected = 0.8490204427886767;

            expect(actual).toBe(expected);
        });

        it("Win Probability of 1200 vs 1500", () => {
            const actual = getWinProbability(1200, 1500);
            const expected = 0.15097955721132328;

            expect(actual).toBe(expected);
        });

        it("Win Probability between 0 and 1", () => {
            const actual = getWinProbability(generateElo(), generateElo());

            expect(actual).toBeLessThanOrEqual(1.0);
            expect(actual).toBeGreaterThanOrEqual(0.0);
        });
    });

    describe("Goal Differential Factor", () => {
        it("Goal Differential Factor with GD=0", () => {
            const actual = getGoalDifferentialFactor(0);
            const expected = 0;

            expect(actual).toBe(expected);
        });

        it("Goal Differential Factor with GD=1", () => {
            const actual = getGoalDifferentialFactor(1);
            const expected = 1;

            expect(actual).toBe(expected);
        });

        it("Goal Differential Factor with GD=3", () => {
            const actual = getGoalDifferentialFactor(3);
            const expected = 1.4771212547196624;

            expect(actual).toBe(expected);
        });
    });

    describe("K-Factor", () => {
        it("K-Factor for Match", () => {
            const actual = getKFactor(false);
            const expected = 12;

            expect(actual).toBe(expected);
        });

        it("K-Factor for Scrim", () => {
            const actual = getKFactor(true);
            const expected = 6;

            expect(actual).toBe(expected);
        });
    });

    describe("Player Elo Calculation", () => {
        it("Elo Calculation 1", () => {
            const actual = getPlayerElo(1200.0, 2, 3, 0.4, 0.45, true, false);
            const expected = 1227.4777535084233;

            expect(actual).toBe(expected);
        });

        it("Elo Calculation 2", () => {
            const actual = getPlayerElo(1200.0, 2, 3, 0.25, 0.45, false, true);
            const expected = 1188.5834617880485;

            expect(actual).toBe(expected);
        });
    });

    describe("Salary Elo", () => {
        it("Should calculate salary elo without elo points", () => {
            const actual = getSalaryElo(1500, []);
            const expected = 1500;

            expect(actual).toBe(expected);
        });

        it("Should calculate salary elo with elo points", () => {
            const actual = getSalaryElo(1500, [{elo: 1400}, {elo: 1600}]);
            const expected = 1500;

            expect(actual).toBe(expected);
        });
    });

    describe("Get Bucket by Salary Elo", () => {
        const buckets: Omit<SkillGroupBucket, "id" | "skillGroup">[] = [
            {minimum: 0, rankoutDirection: "Down", rankoutForced: true},
            {minimum: 1100, salary: 1, rankoutDirection: "Down", rankoutForced: false},
            {minimum: 1200, salary: 2},
            {minimum: 1400, salary: 3},
            {minimum: 1800, salary: 4, rankoutDirection: "Up", rankoutForced: false},
            {minimum: 2000, rankoutDirection: "Up", rankoutForced: true},
        ];

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(502, new Array(...buckets));
            const expected = buckets[0];

            expect(actual).toStrictEqual(expected);
        });

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(502, new Array(...buckets), true);
            const expected = buckets[1];

            expect(actual).toStrictEqual(expected);
        });

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(1512, new Array(...buckets));
            const expected = buckets[3];

            expect(actual).toStrictEqual(expected);
        });

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(1512, new Array(...buckets), true);
            const expected = buckets[3];

            expect(actual).toStrictEqual(expected);
        });

        it("Should return the correct elo bucket", () => {
            const actual = getBucketBySalaryElo(2200, new Array(...buckets), true);
            const expected = buckets[4];

            expect(actual).toStrictEqual(expected);
        });
    });
});
