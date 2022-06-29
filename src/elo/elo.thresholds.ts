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

export const skillGroupUpThresholds: Map<SkillGroups, number> = new Map<SkillGroups, number>([
    [SkillGroups.FOUNDATION, 1750],
    [SkillGroups.ACADEMY, 1750],
    [SkillGroups.CHAMPION, 1750],
    [SkillGroups.MASTER, 1750],
    [SkillGroups.PREMIER, 3000]
]);

export const skillGroupDownThresholds: Map<SkillGroups, number> = new Map<SkillGroups, number>([
    [SkillGroups.FOUNDATION, 1250],
    [SkillGroups.ACADEMY, 1250],
    [SkillGroups.CHAMPION, 1250],
    [SkillGroups.MASTER, 1250],
    [SkillGroups.PREMIER, 1250]
]);

export const skillGroupSoftDownThresholds: Map<SkillGroups, number> = new Map<SkillGroups, number>([
    [SkillGroups.FOUNDATION, 1350],
    [SkillGroups.ACADEMY, 1350],
    [SkillGroups.CHAMPION, 1350],
    [SkillGroups.MASTER, 1350],
    [SkillGroups.PREMIER, 1350]
]);