import {SkillGroups} from "./elo.types";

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
    20.5: 1700, // Added 20.5 and 21 with higher ELO values
    21: 1750
};
