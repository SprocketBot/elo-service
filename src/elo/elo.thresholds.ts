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
        [1525, 12],
        [1425, 11.5],
        [1350, 11],
        [0, 10.5],
    ],
    [SkillGroups.CHAMPION]: [
        [1600, 15],
        [1525, 14.5],
        [1425, 14],
        [1350, 13.5],
        [0, 13],
    ],
    [SkillGroups.MASTER]: [
        [1600, 17.5],
        [1525, 17],
        [1425, 16.5],
        [1350, 16],
        [0, 15.5],
    ],
    [SkillGroups.PREMIER]: [
        [1650, 20],
        [1525, 19.5],
        [1400, 19],
        [1325, 18.5],
        [0, 18],
    ],
};

export const newElosForRankouts = {
    [SkillGroups.FOUNDATION]: [
        1199, 1651,
    ],
    [SkillGroups.ACADEMY]: [
        1349, 1601,
    ],
    [SkillGroups.CHAMPION]: [
        1349, 1601,
    ],
    [SkillGroups.MASTER]: [
        1349, 1601,
    ],
    [SkillGroups.PREMIER]: [
        1324, 1651,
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
    [SkillGroups.ACADEMY]: 1200,
    [SkillGroups.CHAMPION]: 1200,
    [SkillGroups.MASTER]: 1200,
    [SkillGroups.PREMIER]: 1200,
};

export const skillGroupSoftDownThresholds = {
    [SkillGroups.FOUNDATION]: 1300,
    [SkillGroups.ACADEMY]: 1300,
    [SkillGroups.CHAMPION]: 1300,
    [SkillGroups.MASTER]: 1300,
    [SkillGroups.PREMIER]: 1300,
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
    10.5: 1349,
    11: 1424,
    11.5: 1475,
    12: 1525,
    12.5: 1600,
    13: 1349,
    13.5: 1424,
    14: 1475,
    14.5: 1525,
    15: 1600,
    15.5: 1349,
    16: 1424,
    16.5: 1475,
    17: 1525,
    17.5: 1600,
    18: 1324,
    18.5: 1399,
    19: 1450,
    19.5: 1525,
    20: 1650,
};
