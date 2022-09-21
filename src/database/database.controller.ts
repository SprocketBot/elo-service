import {Controller, Get} from "@nestjs/common";

import {CrudService} from "./crud/crud.service";
import {DatabaseService, NewDatabaseService} from "./database.service";

@Controller("database")
export class DatabaseController {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly newDatabaseService: NewDatabaseService,
        private readonly crud: CrudService,
    ) { }

    @Get("players")
    async players(): Promise<unknown> {
        return this.databaseService.getAllPlayers();
    }

    @Get("elo")
    async elo(): Promise<unknown> {
        return this.databaseService.getAllEloData();
    }

    @Get("rounds")
    async rounds(): Promise<unknown> {
        return this.databaseService.getAllRounds();
    }

    @Get("roundelo")
    async roundelo(): Promise<unknown> {
        return this.databaseService.getRoundElo();
    }

    @Get("FUCK")
    async FUCK<FUCK>(): Promise<FUCK> {
        const txn = this.crud.getTransaction();
        console.log({txn});
        const r = await this.newDatabaseService.getEloByPlayerId(txn, 500);
        console.log({r}); // 1409.8462
        await txn.commit();
        console.log("FUCK");
        return {} as FUCK;
    }

    @Get("ALSO_FUCK")
    async ALSO_FUCK<FUCK>(): Promise<FUCK> {
        const txn = this.crud.getTransaction();
        console.log({txn});
        for (let i = 0;i < 5;i++) {
            const mutationOutput = await this.newDatabaseService.setEloByPlayerId(txn, 500, 1409 + i);
            const reQueryOutput = await this.newDatabaseService.getEloByPlayerId(txn, 500);
            console.log({mutationOutput, reQueryOutput}); // 1409.8462
        }
        const mutationOutput = await this.newDatabaseService.setEloByPlayerId(txn, 500, 1409);
        const reQueryOutput = await this.newDatabaseService.getEloByPlayerId(txn, 500);
        console.log({mutationOutput, reQueryOutput}); // 1409.8462

        await txn.commit();
        console.log("FUCK");
        return {} as FUCK;
    }
}
