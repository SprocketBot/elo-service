import { SkillGroups } from "./elo.types"
export const salaryLookup: Map<SkillGroups, Map<number, number>> = new Map<SkillGroups, Map<number, number>>([
    [SkillGroups.FOUNDATION, new Map<number, number>([
        [1650, 10],
        [1600, 9.5],
        [1550, 9],
        [1500, 8.5],
        [1450, 8],
        [1400, 7.5],
        [1350, 7],
        [1300, 6.5],
        [1250, 6.0],
        [1200, 5.5],
        [0, 5],
    ])],
    [SkillGroups.ACADEMY, new Map([
        [1600, 12.5],
        [1525, 12],
        [1425, 11.5],
        [1350, 11],
        [0, 10.5],
    ])],
    [SkillGroups.CHAMPION, new Map([
        [1600, 15],
        [1525, 14.5],
        [1425, 14],
        [1350, 13.5],
        [0, 13],
    ])],
    [SkillGroups.MASTER, new Map([
        [1600, 17.5],
        [1525, 17],
        [1425, 16.5],
        [1350, 16],
        [0, 15.5],
    ])],
    [SkillGroups.PREMIER, new Map([
        [1650, 20],
        [1525, 19.5],
        [1400, 19],
        [1325, 18.5],
        [0, 18],
    ])]
]);

export const newElosForRankouts: Map<SkillGroups, [number, number]> = new Map<SkillGroups, [number, number]>([
    [SkillGroups.FOUNDATION, [1199, 1651]],
    [SkillGroups.ACADEMY, [1349, 1601]],
    [SkillGroups.CHAMPION, [1349, 1601]],
    [SkillGroups.MASTER, [1349, 1601]],
    [SkillGroups.PREMIER, [1324, 1651]]
])
export const skillGroupUpThresholds: Map<SkillGroups, number> = new Map<SkillGroups, number>([
    [SkillGroups.FOUNDATION, 1700],
    [SkillGroups.ACADEMY, 1700],
    [SkillGroups.CHAMPION, 1700],
    [SkillGroups.MASTER, 1700],
    [SkillGroups.PREMIER, 3000]
]);

export const skillGroupDownThresholds: Map<SkillGroups, number> = new Map<SkillGroups, number>([
    [SkillGroups.FOUNDATION, 0],
    [SkillGroups.ACADEMY, 1200],
    [SkillGroups.CHAMPION, 1200],
    [SkillGroups.MASTER, 1200],
    [SkillGroups.PREMIER, 1200]
]);

export const skillGroupSoftDownThresholds: Map<SkillGroups, number> = new Map<SkillGroups, number>([
    [SkillGroups.FOUNDATION, 1300],
    [SkillGroups.ACADEMY, 1300],
    [SkillGroups.CHAMPION, 1300],
    [SkillGroups.MASTER, 1300],
    [SkillGroups.PREMIER, 1300]
]);