import {z} from "zod";

export const ImportPlayerSchema = z.object({
    playerId: z.number(),
    gameId: z.number(),
    organizationId: z.number(),
    skillGroupId: z.number(),
    salary: z.number(),
});

export type ImportPlayer = z.infer<typeof ImportPlayerSchema>;

export const ImportPlayer_Input = ImportPlayerSchema;

export const ImportPlayer_Output = z.boolean();
