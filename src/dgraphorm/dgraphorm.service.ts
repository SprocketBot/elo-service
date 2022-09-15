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
        const fields = Reflect.getMetadata("DGRAPHFIELDS", this.constr) as Array<{
            propertyName: string;
            options: {name: string;};
            field: string;
        }>;

        const fs: Record<string, boolean> = {};
        for (const key of Object.keys(query.fields)) {
            const trueKey = fields.find(f => f.propertyName === key);
            if (!trueKey) throw new Error("Bad key!");

            fs[trueKey.field] = query.fields[key] as boolean;
        }

        console.log(fs);
        const queryy = `{\n\tquery() {\n${this.transform(fs)}\n\t}\n}`;
        console.log(queryy);

        return {} as T;
    }

    transform(options: Record<string, boolean | Record<string, boolean>>): string {
        return this._transform(options as Record<string, boolean>);
    }

    _transform(options: Record<string, boolean | Record<string, boolean>>): string {
        let s = "";

        for (const key of Object.keys(options)) {
            if (options[key] instanceof Object) {
                s += `\t\t${key} {\n`;
                s += `\t${this._transform(options[key] as Record<string, boolean | Record<string, boolean>>)}`;
                s += `\t\t}`;
            } else {
                s += `\t\t${key}\n`;
            }
            
        }

        return s;
    }
}
