import type {Cardinality} from "edgedb/dist/reflection";
import {max, mean, min} from "lodash";

import e from "../../dbschema/edgeql-js";
import type {$expr_Operator} from "../../dbschema/edgeql-js/funcops";
import type {$bool} from "../../dbschema/edgeql-js/modules/std";
import type {SkillGroupBucket} from "../../dbschema/interfaces";

export function And(
    op1: $expr_Operator<$bool, Cardinality.One>,
    op2: $expr_Operator<$bool, Cardinality.One>,
): $expr_Operator<$bool, Cardinality.One> {
    return e.op(op1, "and", op2);
}

export function Or(
    op1: $expr_Operator<$bool, Cardinality.One>,
    op2: $expr_Operator<$bool, Cardinality.One>,
): $expr_Operator<$bool, Cardinality.One> {
    return e.op(op1, "or", op2);
}

export function getWinProbability(playerElo: number, opponentElo: number): number {
    return 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
}

export function getGoalDifferentialFactor(rawGoalDiff: number): number {
    return rawGoalDiff === 0 ? 0 : Math.log10(Math.abs(rawGoalDiff)) + 1.0;
}

export function getKFactor(isScrim: boolean): number {
    return isScrim ? 6 : 12;
}

export function getPlayerElo(
    playerElo: number,
    rawGoalDiff: number,
    numPlayers: number,
    mvpr: number,
    winProbability: number,
    won: boolean,
    isScrim: boolean,
): number {
    const winModifier = won ? 1 : -1;
    const winProbabilityModifier = won ? 1 - winProbability : 0 - winProbability;
    const goalDifferentialFactor = getGoalDifferentialFactor(rawGoalDiff);
    const kFactor = getKFactor(isScrim);
    const newElo =
        playerElo +
        goalDifferentialFactor *
            kFactor *
            numPlayers *
            winProbabilityModifier *
            (1 + winModifier * (mvpr - 1 / numPlayers));

    return newElo < 50 ? 50 : newElo > 3000 ? 3000 : newElo;
}

export function getSalaryElo(currentElo: number, eloPoints: Array<{elo: number}>): number {
    const data = eloPoints.map(p => p.elo);
    const eloMin = min(data) ?? currentElo;
    const eloMax = max(data) ?? currentElo;

    return mean([eloMin, eloMax, currentElo]);
}

export function getBucketBySalaryElo(
    elo: number,
    buckets: Array<Omit<SkillGroupBucket, "id" | "skillGroup">>,
    salaryOnly = false,
): Omit<SkillGroupBucket, "id" | "skillGroup"> | undefined {
    buckets.sort((a, b) => b.minimum - a.minimum);
    if (salaryOnly) buckets = buckets.filter(b => b.salary !== undefined && b.salary !== null);

    for (const bucket of buckets) {
        if (elo >= bucket.minimum) return bucket;
    }

    return buckets[buckets.length - 1];
}
