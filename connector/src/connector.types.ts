import type {z} from "zod";

import * as Schemas from "./schemas";

export const EloBullQueue = "elo";

export enum EloEndpoint {
    ImportGame = "ImportGame",
    ImportOrganization = "ImportOrganization",
    ImportSkillGroup = "ImportSkillGroup",
    ImportPlayer = "ImportPlayer",
    ProcessSalaries = "ProcessSalaries",
    ProcessMatch = "ProcessMatch",
    UpdatePlayerSkillGroup = "UpdatePlayerSkillGroup",
    InvalidateRound = "InvalidateRound",
}

export const EloSchemas = {
    [EloEndpoint.ImportGame]: {
        input: Schemas.ImportGame_Input,
        output: Schemas.ImportGame_Output,
    },
    [EloEndpoint.ImportOrganization]: {
        input: Schemas.ImportOrganization_Input,
        output: Schemas.ImportOrganization_Output,
    },
    [EloEndpoint.ImportSkillGroup]: {
        input: Schemas.ImportSkillGroup_Input,
        output: Schemas.ImportSkillGroup_Output,
    },
    [EloEndpoint.ImportPlayer]: {
        input: Schemas.ImportPlayer_Input,
        output: Schemas.ImportPlayer_Output,
    },
    [EloEndpoint.ProcessSalaries]: {
        input: Schemas.ProcessSalaries_Input,
        output: Schemas.ProcessSalaries_Output,
    },
    [EloEndpoint.ProcessMatch]: {
        input: Schemas.ProcessMatch_Input,
        output: Schemas.ProcessMatch_Output,
    },
    [EloEndpoint.UpdatePlayerSkillGroup]: {
        input: Schemas.UpdatePlayerSkillGroup_Input,
        output: Schemas.UpdatePlayerSkillGroup_Output,
    },
    [EloEndpoint.InvalidateRound]: {
        input: Schemas.InvalidateRound_Input,
        output: Schemas.InvalidateRound_Output,
    },
};

export type EloInput<T extends EloEndpoint> = z.infer<typeof EloSchemas[T]["input"]>;
export type EloOutput<T extends EloEndpoint> = z.infer<typeof EloSchemas[T]["output"]>;

export type JobListener<E extends EloEndpoint> = (d: EloOutput<E>) => Promise<void>;

export interface JobListenerPayload {
    endpoint: EloEndpoint;
    success: JobListener<EloEndpoint>;
    failure: (e: Error) => Promise<void>;
}
