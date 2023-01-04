import {Controller, Get} from "@nestjs/common";

import {NewEloService} from "./new-elo.service";

@Controller("new-elo")
export class NewEloController {
    constructor(private readonly eloService: NewEloService) {}

    @Get()
    async test(): Promise<void> {
        // await this.eloService.importPlayer(10, 4, 1, 1);
        await this.eloService.salariesByGameAndOrganizationId(1, 1, true);
    }
}
