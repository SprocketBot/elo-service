import {z} from "zod";

export const ImportPlayerSchema = z.object({
    foreignId: z.number(),
    salary: z.number(),
    skillGroupId: z.number(),
});

export type ImportPlayer = z.infer<typeof ImportPlayerSchema>;

export const ImportPlayer_Input = ImportPlayerSchema;

export const ImportPlayer_Output = z.boolean();
