import {Controller, Get} from "@nestjs/common";

import type {Player} from "../elo/elo.types";
import {SkillGroups} from "../elo/elo.types";
import {CrudService} from "./crud/crud.service";
import {DatabaseService, NewDatabaseService} from "./database.service";

/* eslint-disable */
@Controller("database")
export class DatabaseController {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly newDatabaseService: NewDatabaseService,
        private readonly crud: CrudService,
    ) { }

    @Get("players")
    async players(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.newDatabaseService.getAllPlayers(txn);
	console.log(result);
        await txn.commit();
        return result;
    }

    @Get("elo")
    async elo(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.newDatabaseService.getAllEloData(txn);
        await txn.commit();
        return result;
    }

    @Get("rounds")
    async rounds(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.newDatabaseService.getAllRounds(txn);
        await txn.commit();
        return result;
    }

    @Get("roundelo")
    async roundelo(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.newDatabaseService.getRoundElo(txn);
        await txn.commit();
        return result;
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

    @Get("getPlayerById")
    async getPlayerById(): Promise<string> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.newDatabaseService.getPlayerById(txn, 500);
        await txn.commit();
        return result;
    }

    @Get("getPlayersInSkillGroup")
    async getPlayersInSkillGroup(): Promise<Player[]> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.newDatabaseService.getPlayersInSkillGroup(txn, SkillGroups.CHAMPION);
        await txn.commit();
        return result;
    }

    @Get("setSalaryAndModifySkillGroup")
    async setSalaryAndModifySkillGroup(): Promise<void> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        await this.newDatabaseService.setSalaryAndModifySkillGroup(txn, 500, 12.5, -1);
        await txn.commit();
    }

    @Get("setSalaryAndSkillGroup")
    async setSalaryAndSkillGroup(): Promise<void> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        await this.newDatabaseService.setSalaryAndSkillGroup(txn, 500, 12.5, SkillGroups.CHAMPION);
        await txn.commit();
    }

    @Get("getSalaryEloByPlayerId")
    async getSalaryEloByPlayerId(): Promise<number> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.newDatabaseService.getSalaryEloByPlayerId(txn, 500);
        await txn.commit();
        return result;
    }

    @Get("createNewPlayer")
    async createNewPlayer(): Promise<void> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.newDatabaseService.createNewPlayer(txn, 500, "The Shuckster", 14.0, 3, 1500);
	const result1 = await this.newDatabaseService.createNewPlayer(txn, 501, "DaNigel", 13.5, 3, 1350);
	await txn.commit();
	console.log(result);
    }
}
