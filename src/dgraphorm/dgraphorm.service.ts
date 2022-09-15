import {Inject, Injectable} from "@nestjs/common";
import {DgraphClient} from "dgraph-js";

import type {FindOneOptions} from "./dgraphorm.types";
import {Class} from "./dgraphorm.types";
import {translateToFieldSelect} from "./util/utils";

@Injectable()
export class DgraphormService {}

@Injectable()
export class DgraphRepository<T> {
    constructor(private readonly constr: Class<T>, @Inject("DGRAPH_CLIENT") private readonly dgraphClient: DgraphClient) {}

    async findOneOrFail(query: FindOneOptions<T>): Promise<T> {
        console.log(translateToFieldSelect(query.fields as Record<string, boolean | Record<string, boolean>>));

        console.log(Reflect.getMetadata("DGRAPHFIELDS", this.constr));
        return {} as T;
    }
}
