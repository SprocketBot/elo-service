import {RankoutDirection} from "@sprocketbot/elo-connector";

export const mockSkillGroups = {
    academy: {
        id: "0xACADEMY",
        foreignId: 4,
        ordinal: 4,
        startValues: {up: 1150, down: 1900},
        game: {id: 1},
        organization: {id: 1},
        buckets: [
            {minimum: 0, rankoutDirection: RankoutDirection.Down, rankoutForced: true},
            {minimum: 1100, salary: 1, rankoutDirection: RankoutDirection.Down, rankoutForced: false},
            {minimum: 1200, salary: 2},
            {minimum: 1400, salary: 3},
            {minimum: 1800, salary: 4, rankoutDirection: RankoutDirection.Up, rankoutForced: false},
            {minimum: 2000, rankoutDirection: RankoutDirection.Up, rankoutForced: true},
        ],
    },
    champion: {
        id: "0xCHAMPION",
        foreignId: 3,
        ordinal: 3,
        startValues: {up: 1150, down: 1900},
        game: {id: 1},
        organization: {id: 1},
        buckets: [
            {minimum: 0, rankoutDirection: RankoutDirection.Down, rankoutForced: true},
            {minimum: 1100, salary: 5, rankoutDirection: RankoutDirection.Down, rankoutForced: false},
            {minimum: 1200, salary: 6},
            {minimum: 1400, salary: 7},
            {minimum: 1800, salary: 8, rankoutDirection: RankoutDirection.Up, rankoutForced: false},
            {minimum: 2000, rankoutDirection: RankoutDirection.Up, rankoutForced: true},
        ],
    },
    master: {
        id: "0xMASTER",
        foreignId: 2,
        ordinal: 2,
        startValues: {up: 1150, down: 1900},
        game: {id: 1},
        organization: {id: 1},
        buckets: [
            {minimum: 0, rankoutDirection: RankoutDirection.Down, rankoutForced: true},
            {minimum: 1100, salary: 9, rankoutDirection: RankoutDirection.Down, rankoutForced: false},
            {minimum: 1200, salary: 10},
            {minimum: 1400, salary: 11},
            {minimum: 1800, salary: 12, rankoutDirection: RankoutDirection.Up, rankoutForced: false},
            {minimum: 2000, rankoutDirection: RankoutDirection.Up, rankoutForced: true},
        ],
    },
};

type SkillGroup = typeof mockSkillGroups[keyof typeof mockSkillGroups];

interface Player {
    id: string;
    foreignId: number;
    elo: number;
    eloPoints: Array<{elo: number}>;
    skillGroup: SkillGroup;
}

export function getMockPlayer(
    id: string,
    foreignId: number,
    elo: number,
    eloPoints: Array<{elo: number}>,
    skillGroup: SkillGroup,
): Player {
    return {id, foreignId, elo, eloPoints, skillGroup};
}

export const mockPlayerFactories = {
    hyper: (elo: number, eloPoints: Array<{elo: number}>, skillGroup: SkillGroup): Player =>
        getMockPlayer("0xHYPERCODER", 69, elo, eloPoints, skillGroup),
};
