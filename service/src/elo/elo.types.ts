import type {RoundPlayer, RoundSummary} from "@sprocketbot/elo-connector";

export type ForeignRoundPlayer = Omit<RoundPlayer, "playerId"> & {foreignId: number};

export type ForeignRoundSummary = Omit<RoundSummary, "roundId" | "orangeTeam" | "blueTeam"> & {
    foreignId: number;
    orangeTeam: ForeignRoundPlayer[];
    blueTeam: ForeignRoundPlayer[];
};
