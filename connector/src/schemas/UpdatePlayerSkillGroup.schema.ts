import {z} from "zod";

export const UpdatePlayerSkillGroupSchema = z.object({
    playerId: z.number(),
    skillGroupId: z.number(),
    salary: z.number(),
});

export type UpdatePlayerSkillGroup = z.infer<typeof UpdatePlayerSkillGroupSchema>;

export const UpdatePlayerSkillGroup_Input = UpdatePlayerSkillGroupSchema;

export const UpdatePlayerSkillGroup_Output = z.boolean();
