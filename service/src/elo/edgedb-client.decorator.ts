import {Inject} from "@nestjs/common";

export const EdgeDBClient = "EDGEDB_CLIENT";

export function InjectClient(): ReturnType<typeof Inject> {
    return Inject(EdgeDBClient);
}
