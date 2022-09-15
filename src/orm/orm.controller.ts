import {Controller, Get} from "@nestjs/common";

import {OrmService} from "./orm.service";

@Controller("orm")
export class OrmController {
    constructor(private readonly s: OrmService) {}

    @Get("test")
    async test(): Promise<string> {
        await this.s.getPlayer({
            where: {
                "Player.elo": 12300,
            },
            relations: {
                "Player.salary": true,
                "Player.elo": true,
                "Player.game": {
                    "Game.title": true,
                },
            },
        });

        return "OKAY I GUESS";
    }

    @Get("t")
    async t(): Promise<string> {
        await this.s.test();
        
        return "OKAY I GUESS";
    }
}
