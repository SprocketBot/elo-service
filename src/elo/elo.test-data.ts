import type {CalculateEloForMatchInput, MatchSummary} from "../elo-connector/schemas";
import {
    GameMode, TeamColor,
} from "../elo-connector/schemas";

const match1: MatchSummary = {
    id: 1,
    playedAt: "2022-09-22T00:00:00.000Z",
    orangeWon: true,
    scoreOrange: 2,
    scoreBlue: 1,
    orange: [
        {
            id: 2942,
            name: "Nigel Thornbrake",
            team: TeamColor.ORANGE,
            mvpr: 4.65,
        },
        {
            id: 2012,
            name: "Shuckle",
            team: TeamColor.ORANGE,
            mvpr: 3.25,
        },
    ],
    blue: [
        {
            id: 2633,
            name: "HyperCoder",
            team: TeamColor.BLUE,
            mvpr: 2.75,
        },
        {
            id: 2231,
            name: "CodeRedJack",
            team: TeamColor.BLUE,
            mvpr: 1.65,
        },
    ],
};

const match2: MatchSummary = {
    id: 2,
    playedAt: "2022-09-22T00:00:00.000Z",
    orangeWon: true,
    scoreOrange: 2,
    scoreBlue: 1,
    orange: [
        {
            id: 2942,
            name: "Nigel Thornbrake",
            team: TeamColor.ORANGE,
            mvpr: 4.65,
        },
        {
            id: 2012,
            name: "Shuckle",
            team: TeamColor.ORANGE,
            mvpr: 3.25,
        },
    ],
    blue: [
        {
            id: 2633,
            name: "HyperCoder",
            team: TeamColor.BLUE,
            mvpr: 2.75,
        },
        {
            id: 2231,
            name: "CodeRedJack",
            team: TeamColor.BLUE,
            mvpr: 1.65,
        },
    ],
};

const match3: MatchSummary = {
    id: 3,
    playedAt: "2022-09-22T00:00:00.000Z",
    orangeWon: true,
    scoreOrange: 2,
    scoreBlue: 1,
    orange: [
        {
            id: 2942,
            name: "Nigel Thornbrake",
            team: TeamColor.ORANGE,
            mvpr: 4.65,
        },
        {
            id: 2012,
            name: "Shuckle",
            team: TeamColor.ORANGE,
            mvpr: 3.25,
        },
    ],
    blue: [
        {
            id: 2633,
            name: "HyperCoder",
            team: TeamColor.BLUE,
            mvpr: 2.75,
        },
        {
            id: 2231,
            name: "CodeRedJack",
            team: TeamColor.BLUE,
            mvpr: 1.65,
        },
    ],
};

export const TestPayload1: CalculateEloForMatchInput = {
    id: 1,
    numGames: 3,
    isScrim: true,
    gameMode: GameMode.DOUBLES,
    gameStats: [
        match1,
        match2,
        match3,
    ],
};
