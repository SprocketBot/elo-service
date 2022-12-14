import {Inject} from "@nestjs/common";

import {EdgeDBClient} from "./new-elo.types";

export function InjectClient(): ReturnType<typeof Inject> {
    return Inject(EdgeDBClient);
}
