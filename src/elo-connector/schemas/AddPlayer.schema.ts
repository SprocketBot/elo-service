import {z} from "zod";

export enum SkillGroups {
    FOUNDATION = "FOUNDATION",
    ACADEMY = "ACADEMY",
    CHAMPION = "CHAMPION",
    MASTER = "MASTER",
    PREMIER = "PREMIER",
    NONE = "NONE",
}

export const EloPlayer = z.object({
    id: z.number(),
    name: z.string(),
    salary: z.number(),
    skillGroup: z.nativeEnum(SkillGroups),
    elo: z.number(),
});

export const AddPlayer_Input = z.array(EloPlayer);

export const AddPlayer_Output = z.object({});
