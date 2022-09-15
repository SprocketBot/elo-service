import {Inject} from "@nestjs/common";

import type {Class} from "../dgraphorm.types";

export function InjectRepository<T>(entity: Class<T>): ReturnType<typeof Inject> {
    return Inject(entity.name);
}
