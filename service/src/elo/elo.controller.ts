import {Controller, Get} from "@nestjs/common";

import {EloService} from "./elo.service";

@Controller("new-elo")
export class EloController {
    constructor(private readonly eloService: EloService) {}

    @Get()
    async test(): Promise<void> {
        // await this.eloService.importPlayer(10, 4, 1, 1);
        await this.eloService.salariesByGameAndOrganizationForeignId(1, 1, true);
    }
}
