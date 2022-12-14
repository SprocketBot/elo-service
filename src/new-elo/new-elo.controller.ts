import {Controller, Get} from "@nestjs/common";

import {NewEloService} from "./new-elo.service";

@Controller("new-elo")
export class NewEloController {
    constructor(private readonly eloService: NewEloService) {}

    @Get()
    async test(): Promise<void> {
        await this.eloService.importPlayer(5, 2, 1, 1);
    }
}
