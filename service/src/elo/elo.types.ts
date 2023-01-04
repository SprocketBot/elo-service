export interface ForeignRoundPlayer {
    foreignId: number;
    mvpr: number;
}

export interface ForeignRoundSummary {
    foreignId: number;
    orangeScore: number;
    orangeTeam: ForeignRoundPlayer[];
    blueScore: number;
    blueTeam: ForeignRoundPlayer[];
}
