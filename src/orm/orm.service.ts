/* eslint-disable no-console */
import {Injectable, Logger} from "@nestjs/common";
import {z} from "zod";

import {Player} from "./models/player.model";

const GameSchema = z.object({
    "Game.foreignId": z.number(),
    "Game.title": z.string(),
});

const PlayerSchema = z.object({
    "Player.foreignId": z.number(),
    "Player.skillGroup": z.number(),
    "Player.game": GameSchema,
    "Player.organization": z.number(),
    "Player.elo": z.number(),
    "Player.eloData": z.array(z.number()),
    "Player.salary": z.number(),
});

type Playerr = z.infer<typeof PlayerSchema>;

type FetchOptions<T> = {
    [K in keyof T]?: boolean | FetchOptions<T[keyof T]>;
};

type WhereOptions<T> = {
    [K in keyof T]?: K | WhereOptions<T[keyof T]>;
};

@Injectable()
export class OrmService {
    private readonly logger = new Logger(OrmService.name);

    async getPlayer(options: {where: WhereOptions<Playerr>; relations: FetchOptions<Playerr>;}): Promise<Playerr> {
        const query = `{\n\tquery() {\n${this.transform(options.relations)}\n\t}\n}`;

        this.logger.log(query);

        return {} as Playerr;
    }

    transform(options: FetchOptions<Playerr>): string {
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

    async test(): Promise<void> {
        console.log(Reflect.getMetadata("DGRAPHSCHEMA", Player));
        console.log(Reflect.getMetadata("DGRAPHSCHEMAOPTIONS", Player));
        console.log(Reflect.getMetadata("DGRAPHFIELDS", Player));
    }
}
