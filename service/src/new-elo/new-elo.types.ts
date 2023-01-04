import {z} from "zod";

export const EdgeDBClient = "EDGEDB_CLIENT";

// TODO: Move this to elo connector
export const PlayerRankoutPayloadSchema = z.object({
    skillGroupId: z.number(),
    salary: z.number(),
    forced: z.boolean(),
});

export const PlayerSalaryPayloadSchema = z.object({
    playerId: z.number(),
    salary: z.number(),
    rankout: PlayerRankoutPayloadSchema.optional(),
});

export type PlayerSalaryPayload = z.infer<typeof PlayerSalaryPayloadSchema>;

export const RoundPlayerSchema = z.object({
    foreignId: z.number(),
    mvpr: z.number(),
});

export const RoundSummarySchema = z.object({
    foreignId: z.number(),
    orangeScore: z.number(),
    orangeTeam: z.array(RoundPlayerSchema),
    blueScore: z.number(),
    blueTeam: z.array(RoundPlayerSchema),
});

export type RoundSummary = z.infer<typeof RoundSummarySchema>;
