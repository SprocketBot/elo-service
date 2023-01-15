import {z} from "zod";

export const InvalidateRoundSchema = z.object({
    roundId: z.number(),
    invalidated: z.boolean(),
});

export type InvalidateRound = z.infer<typeof InvalidateRoundSchema>;

export const InvalidateRound_Input = InvalidateRoundSchema;

export const InvalidateRound_Output = z.boolean();
