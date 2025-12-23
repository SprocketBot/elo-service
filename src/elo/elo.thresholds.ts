import {SkillGroups} from "./elo.types";

// Salary caps for each skill group (max salary allowed in that group)
export const skillGroupSalaryCaps = {
    [SkillGroups.FOUNDATION]: 11,
    [SkillGroups.ACADEMY]: 13.5,
    [SkillGroups.CHAMPION]: 16,
    [SkillGroups.MASTER]: 18.5,
    [SkillGroups.PREMIER]: 21,
};

// Skill group names for logging
export const skillGroupNames = {
    [SkillGroups.FOUNDATION]: "Foundation",
    [SkillGroups.ACADEMY]: "Academy",
    [SkillGroups.CHAMPION]: "Champion",
    [SkillGroups.MASTER]: "Master",
    [SkillGroups.PREMIER]: "Premier",
};

export const salaryLookup = { // Made changes for new Salary ranges being 5-21.
    [SkillGroups.FOUNDATION]: [
        [1650, 11],
        [1600, 10.5],
        [1550, 10],
        [1500, 9.5],
        [1450, 9],
        [1400, 8.5],
        [1350, 8],
        [1300, 7.5],
        [1250, 7],
        [1200, 6.5],
        [1150, 6],
        [1100, 5.5],
        [0, 5],
    ],
    [SkillGroups.ACADEMY]: [
        [1600, 13.5],
        [1500, 13],
        [1400, 12.5],
        [1300, 12],
        [0, 11.5],
    ],
    [SkillGroups.CHAMPION]: [
        [1600, 16],
        [1500, 15.5],
        [1400, 15],
        [1300, 14.5],
        [0, 14],
    ],
    [SkillGroups.MASTER]: [
        [1600, 18.5],
        [1500, 18],
        [1400, 17.5],
        [1300, 17],
        [0, 16.5],
    ],
    [SkillGroups.PREMIER]: [
        [1600, 21],
        [1500, 20.5],
        [1400, 20],
        [1300, 19.5],
        [0, 19],
    ],
};

export const newElosForRankouts = {
    [SkillGroups.FOUNDATION]: [
        1099, 1650, // Moved 1199 to 1099 since new FL starter ELO moves from 1200 to 1100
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
        1250, 1650,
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
    5: 1050,
    5.5: 1100,
    6: 1150,
    6.5: 1200,
    7: 1250,
    7.5: 1300,
    8: 1350,
    8.5: 1400,
    9: 1450,
    9.5: 1500,
    10: 1550,
    10.5: 1600,
    11: 1650,
    11.5: 1250,
    12: 1350,
    12.5: 1450,
    13: 1550,
    13.5: 1650,
    14: 1250,
    14.5: 1350,
    15: 1450,
    15.5: 1550,
    16: 1650,
    16.5: 1250,
    17: 1350,
    17.5: 1450,
    18: 1550,
    18.5: 1650,
    19: 1250,
    19.5: 1350,
    20: 1450,
    20.5: 1550,
    21: 1650,
};
