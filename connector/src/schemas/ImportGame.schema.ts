import {z} from "zod";

export const ImportGameSchema = z.object({
    gameId: z.number(),
});

export type ImportGame = z.infer<typeof ImportGameSchema>;

export const ImportGame_Input = ImportGameSchema;

export const ImportGame_Output = z.boolean();
