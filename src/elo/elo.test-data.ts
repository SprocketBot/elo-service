import { GameMode, PlayerSummary, MatchSummary, SeriesStatsPayload, TeamColor } from "./elo.types";

const match1: MatchSummary = {
    id: 1,
    orangeWon: true,
    scoreOrange: 2,
    scoreBlue: 1,
    orange: new Array(
        {
            id: 1,
            name: "Nigel Thornbrake",
            team: TeamColor.ORANGE,
            mvpr: 4.65
        },
        {
            id: 2,
            name: "Shuckle",
            team: TeamColor.ORANGE,
            mvpr: 3.25
        },
    ),
    blue: new Array(
        {
            id: 3,
            name: "HyperCoder",
            team: TeamColor.BLUE,
            mvpr: 2.75
        },
        {
            id: 4,
            name: "CodeRedJack",
            team: TeamColor.BLUE,
            mvpr: 1.65
        },
    )
}

const match2: MatchSummary = {
    id: 1,
    orangeWon: true,
    scoreOrange: 2,
    scoreBlue: 1,
    orange: new Array(
        {
            id: 1,
            name: "Nigel Thornbrake",
            team: TeamColor.ORANGE,
            mvpr: 4.65
        },
        {
            id: 2,
            name: "Shuckle",
            team: TeamColor.ORANGE,
            mvpr: 3.25
        },
    ),
    blue: new Array(
        {
            id: 3,
            name: "HyperCoder",
            team: TeamColor.BLUE,
            mvpr: 2.75
        },
        {
            id: 4,
            name: "CodeRedJack",
            team: TeamColor.BLUE,
            mvpr: 1.65
        },
    )
}

const match3: MatchSummary = {
    id: 1,
    orangeWon: true,
    scoreOrange: 2,
    scoreBlue: 1,
    orange: new Array(
        {
            id: 1,
            name: "Nigel Thornbrake",
            team: TeamColor.ORANGE,
            mvpr: 4.65
        },
        {
            id: 2,
            name: "Shuckle",
            team: TeamColor.ORANGE,
            mvpr: 3.25
        },
    ),
    blue: new Array(
        {
            id: 3,
            name: "HyperCoder",
            team: TeamColor.BLUE,
            mvpr: 2.75
        },
        {
            id: 4,
            name: "CodeRedJack",
            team: TeamColor.BLUE,
            mvpr: 1.65
        },
    )
}

export const TestPayload1: SeriesStatsPayload = {
    id: 1,
    numGames: 3,
    isScrim: true,
    gameMode: GameMode.DOUBLES,
    gameStats: new Array(
        match1,
        match2,
        match3
    )
}