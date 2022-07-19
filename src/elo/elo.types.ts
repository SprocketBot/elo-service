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

export enum SkillGroups {
    FOUNDATION,
    ACADEMY,
    CHAMPION,
    MASTER,
    PREMIER
}

export const NUM_SKILL_GROUPS = 5;

export enum DegreeOfStiffness {
    SOFT,
    FIRM,
    HARD
}

export interface RankoutPayload {
    newSalary: number;
    sgDelta: number;
    degreeOfStiffness: DegreeOfStiffness;
}

export interface SalaryPayloadItem {
    playerId: number;
    newSalary: number;
    sgDelta: number;
    degreeOfStiffness: DegreeOfStiffness;
}

export interface SalaryJobPayload {
    jobType: string,
    data: Array<Array<SalaryPayloadItem>>
}

export interface Player {
    pid: number;
}

export interface RoundMetadata {
    uid: string;
    id: number;
    orangeWon: boolean;
    scoreOrange: number;
    scoreBlue: number;
    gameMode: GameMode;
    isScrim: boolean;
    blue: Array<PlayerSummary>;
    orange: Array<PlayerSummary>;
}

export interface PlayerSummary {
    id: number;
    name: string;
    team: TeamColor;
    mvpr: number;
}

export interface MatchSummary {
    id: number;
    orangeWon: boolean;
    scoreOrange: number;
    scoreBlue: number;
    blue: Array<PlayerSummary>;
    orange: Array<PlayerSummary>;
}

export interface SeriesStatsPayload {
    id: number;
    numGames: number;
    isScrim: boolean;
    gameMode: GameMode;
    gameStats: Array<MatchSummary>;
}

export interface EloData {
    uid: string;
    id: number;
    elo: number;
    player: Player;
    next: EloData | undefined;
    previous: EloData | undefined;
    timestamp: Date;
}

export interface Round {
    id: number;
    elodata: EloData[];
}
