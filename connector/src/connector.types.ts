import type {z} from "zod";

import * as Schemas from "./schemas";

export const EloBullQueue = "elo";

export enum EloEndpoint {
    ImportPlayer = "ImportPlayer",
}

export const EloSchemas = {
    [EloEndpoint.ImportPlayer]: {
        input: Schemas.ImportPlayer_Input,
        output: Schemas.ImportPlayer_Output,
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
