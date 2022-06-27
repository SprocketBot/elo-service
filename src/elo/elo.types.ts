export interface EloInput {
    oldElo: number;
    goalDiff: number;
    numPlayers: number;
    mvpr: number;
    winProb: number;
    isWin: boolean;
    isScrim: boolean;
}

export enum TeamColor {
    ORANGE,
    BLUE
}

export enum GameMode {
    DOUBLES,
    STANDARD
}

export interface PlayerSummary {
    id: number;
    name: string;
    team: TeamColor;
    mvpr: number;
}

export interface MatchSummary {
    id: number;
    blue: Array<PlayerSummary>;
    orange: Array<PlayerSummary>;
}

export interface SeriesStatsPayload {
    numGames: number;
    gameMode: GameMode;
    gameStats: Array<MatchSummary>;
}

