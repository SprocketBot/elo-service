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
