import {z} from "zod";

export const RoundPlayerSchema = z.object({
    playerId: z.number(),
    mvpr: z.number(),
});

export type RoundPlayer = z.infer<typeof RoundPlayerSchema>;

export const RoundSummarySchema = z.object({
    roundId: z.number(),
    orangeScore: z.number(),
    orangeTeam: z.array(RoundPlayerSchema),
    blueScore: z.number(),
    blueTeam: z.array(RoundPlayerSchema),
});

export type RoundSummary = z.infer<typeof RoundSummarySchema>;

export const ProcessMatchSchema = z.object({
    matchId: z.number(),
    isScrim: z.boolean(),
    teamSize: z.number(),
    rounds: z.array(RoundSummarySchema),
});

export type ProcessMatch = z.infer<typeof ProcessMatchSchema>;

export const ProcessMatch_Input = ProcessMatchSchema;

export const ProcessMatch_Output = z.boolean();
