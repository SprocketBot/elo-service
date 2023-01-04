import {z} from "zod";

export enum ProcessSalariesBy {
    GameAndOrganization = "GameAndOrganization",
    SkillGroup = "SkillGroup",
    Player = "Player",
}

export const ProcessSalariesBaseSchema = z.object({
    by: z.nativeEnum(ProcessSalariesBy),
    processRankouts: z.boolean(),
});

export const ProcessSalariesByGameAndOrganizationSchema = ProcessSalariesBaseSchema.extend({
    by: z.literal(ProcessSalariesBy.GameAndOrganization),
    gameId: z.number(),
    organizationId: z.number(),
});

export const ProcessSalariesBySkillGroupSchema = ProcessSalariesBaseSchema.extend({
    by: z.literal(ProcessSalariesBy.SkillGroup),
    skillGroupId: z.number(),
});

export const ProcessSalariesByPlayerSchema = ProcessSalariesBaseSchema.extend({
    by: z.literal(ProcessSalariesBy.Player),
    playerId: z.number(),
});

export const ProcessSalariesSchema = z.union([
    ProcessSalariesByGameAndOrganizationSchema,
    ProcessSalariesBySkillGroupSchema,
    ProcessSalariesByPlayerSchema,
]);

export type ProcessSalaries = z.infer<typeof ProcessSalariesSchema>;

export const ProcessSalaries_Input = ProcessSalariesSchema;

export const RankoutPayloadSchema = z.object({
    skillGroupId: z.number(),
    salary: z.number(),
    forced: z.boolean(),
});

export type RankoutPayload = z.infer<typeof RankoutPayloadSchema>;

export const SalaryPayloadSchema = z.object({
    playerId: z.number(),
    skillGroupId: z.number(),
    salary: z.number(),
    rankout: RankoutPayloadSchema.optional(),
});

export type SalaryPayload = z.infer<typeof SalaryPayloadSchema>;

export const ProcessSalaries_Output = z.array(SalaryPayloadSchema);
