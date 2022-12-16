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

export function getSalaryElo(currentElo: number, eloPoints: Array<{elo: number}>): number {
    const data = eloPoints.map(p => p.elo);
    const eloMin = min(data) ?? currentElo;
    const eloMax = max(data) ?? currentElo;

    return mean([eloMin, eloMax, currentElo]);
}

export function getBucketBySalaryElo(
    elo: number,
    buckets: Array<Omit<SkillGroupBucket, "id" | "skillGroup">>,
    // salaryOnly = false,
): Omit<SkillGroupBucket, "id" | "skillGroup"> | undefined {
    buckets.sort((a, b) => b.minimum - a.minimum);
    // if (salaryOnly) buckets = buckets.filter(b => b.salary !== undefined && b.salary !== null);

    for (const bucket of buckets) {
        if (elo >= bucket.minimum) return bucket;
    }
}
