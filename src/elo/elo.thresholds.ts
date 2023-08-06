import {SkillGroups} from "./elo.types";

export const salaryLookup = {
    [SkillGroups.FOUNDATION]: [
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
    ],
    [SkillGroups.ACADEMY]: [
        [1600, 12.5],
        [1500, 12],
        [1400, 11.5],
        [1300, 11],
        [0, 10.5],
    ],
    [SkillGroups.CHAMPION]: [
        [1600, 15],
        [1500, 14.5],
        [1400, 14],
        [1300, 13.5],
        [0, 13],
    ],
    [SkillGroups.MASTER]: [
        [1600, 17.5],
        [1500, 17],
        [1400, 16.5],
        [1300, 16],
        [0, 15.5],
    ],
    [SkillGroups.PREMIER]: [
        [1600, 20],
        [1500, 19.5],
        [1400, 19],
        [1300, 18.5],
        [0, 18],
    ],
};

export const newElosForRankouts = {
    [SkillGroups.FOUNDATION]: [
        1199, 1650,
    ],
    [SkillGroups.ACADEMY]: [
        1250, 1650,
    ],
    [SkillGroups.CHAMPION]: [
        1250, 1650,
    ],
    [SkillGroups.MASTER]: [
        1250, 1650,
    ],
    [SkillGroups.PREMIER]: [
        1324, 1650,
    ],
};

export const skillGroupUpThresholds = {
    [SkillGroups.FOUNDATION]: 1700,
    [SkillGroups.ACADEMY]: 1700,
    [SkillGroups.CHAMPION]: 1700,
    [SkillGroups.MASTER]: 1700,
    [SkillGroups.PREMIER]: 3000,
};

export const skillGroupDownThresholds = {
    [SkillGroups.FOUNDATION]: 0,
    [SkillGroups.ACADEMY]: 1100,
    [SkillGroups.CHAMPION]: 1100,
    [SkillGroups.MASTER]: 1100,
    [SkillGroups.PREMIER]: 1100,
};

export const skillGroupSoftDownThresholds = {
    [SkillGroups.FOUNDATION]: 1200,
    [SkillGroups.ACADEMY]: 1200,
    [SkillGroups.CHAMPION]: 1200,
    [SkillGroups.MASTER]: 1200,
    [SkillGroups.PREMIER]: 1200,
};

export const salaryToElo = {
    5: 1150,
    5.5: 1200,
    6: 1250,
    6.5: 1300,
    7: 1350,
    7.5: 1400,
    8: 1450,
    8.5: 1500,
    9: 1550,
    9.5: 1600,
    10: 1650,
    10.5: 1250,
    11: 1350,
    11.5: 1450,
    12: 1550,
    12.5: 1650,
    13: 1250,
    13.5: 1350,
    14: 1450,
    14.5: 1550,
    15: 1650,
    15.5: 1250,
    16: 1350,
    16.5: 1450,
    17: 1550,
    17.5: 1650,
    18: 1250,
    18.5: 1350,
    19: 1450,
    19.5: 1550,
    20: 1650,
};
