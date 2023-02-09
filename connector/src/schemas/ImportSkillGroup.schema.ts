import {z} from "zod";

export enum RankoutDirection {
    Down = "Down",
    Up = "Up",
}

export const SkillGroupBucketSchema = z.object({
    minimum: z.number().min(0),
    salary: z.number().optional(),
    rankoutDirection: z.nativeEnum(RankoutDirection).optional(),
    rankoutForced: z.boolean().optional(),
});

export type SkillGroupBucket = z.infer<typeof SkillGroupBucketSchema>;

export const ImportSkillGroupSchema = z.object({
    skillGroupId: z.number(),
    ordinal: z.number().min(0),
    startValues: z.object({down: z.number(), up: z.number()}),
    gameId: z.number(),
    organizationId: z.number(),
    buckets: z.array(SkillGroupBucketSchema),
});

export type ImportSkillGroup = z.infer<typeof ImportSkillGroupSchema>;

export const ImportSkillGroup_Input = ImportSkillGroupSchema;

export const ImportSkillGroup_Output = z.boolean();
