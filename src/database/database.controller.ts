import {
    Controller, Get, Post, Query,
} from "@nestjs/common";

import type {Player} from "../elo/elo.types";
import {SkillGroups} from "../elo/elo.types";
import {CrudService} from "./crud/crud.service";
import {DatabaseService} from "./database.service";

/* eslint-disable */
@Controller("database")
export class DatabaseController {
    constructor(
        private readonly dbService: DatabaseService,
        private readonly crud: CrudService,
    ) { }

    @Get("players")
    async players(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.dbService.getAllPlayers(txn);
	console.log(result);
        await txn.commit();
        return result;
    }

    @Get("elo")
    async elo(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.dbService.getAllEloData(txn);
        await txn.commit();
        return result;
    }

    @Get("rounds")
    async rounds(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.dbService.getAllRounds(txn);
        await txn.commit();
        return result;
    }

    @Get("roundelo")
    async roundelo(): Promise<unknown> {
        const txn = this.crud.getTransaction();
        const result = await this.dbService.getRoundElo(txn);
        await txn.commit();
        return result;
    }

    @Get("FUCK")
    async FUCK<FUCK>(): Promise<FUCK> {
        const txn = this.crud.getTransaction();
        console.log({txn});
        const r = await this.dbService.getEloByPlayerId(txn, 500);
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
            const mutationOutput = await this.dbService.setEloByPlayerId(txn, 500, 1409 + i);
            const reQueryOutput = await this.dbService.getEloByPlayerId(txn, 500);
            console.log({mutationOutput, reQueryOutput}); // 1409.8462
        }
        const mutationOutput = await this.dbService.setEloByPlayerId(txn, 500, 1409);
        const reQueryOutput = await this.dbService.getEloByPlayerId(txn, 500);
        console.log({mutationOutput, reQueryOutput}); // 1409.8462

        await txn.commit();
        console.log("FUCK");
        return {} as FUCK;
    }

    @Get("getPlayerById")
    async getPlayerById(): Promise<string> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.dbService.getPlayerById(txn, 500);
        await txn.commit();
        return result;
    }

    @Get("setEloByPlayerId")
    async setEloByPlayerId(): Promise<string> {
        const txn = this.crud.getTransaction();
        const result = await this.dbService.setEloByPlayerId(txn, 500, 1450);
        await txn.commit();
        return result;
    }

    @Get("getPlayersInSkillGroup")
    async getPlayersInSkillGroup(): Promise<Player[]> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.dbService.getPlayersInSkillGroup(txn, SkillGroups.CHAMPION);
        await txn.commit();
        return result;
    }

    @Get("setSalaryAndModifySkillGroup")
    async setSalaryAndModifySkillGroup(): Promise<void> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        await this.dbService.setSalaryAndModifySkillGroup(txn, 500, 12.5, -1);
        await txn.commit();
    }

    @Get("setSalaryAndSkillGroup")
    async setSalaryAndSkillGroup(): Promise<void> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        await this.dbService.setSalaryAndSkillGroup(txn, 500, 14.0, SkillGroups.CHAMPION);
        await txn.commit();
    }

    @Get("getSalaryEloByPlayerId")
    async getSalaryEloByPlayerId(): Promise<number> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.dbService.getSalaryEloByPlayerId(txn, 500);
        await txn.commit();
        return result;
    }

    @Get("createNewPlayer")
    async createNewPlayer(): Promise<void> {
        const txn = this.crud.getTransaction();
        console.log(txn);
        const result = await this.dbService.createNewPlayer(txn, 500, "The Shuckster", 14.0, 3, 1500);
	    const result1 = await this.dbService.createNewPlayer(txn, 501, "DaNigel", 13.5, 3, 1350);
	    await txn.commit();
	    console.log(result);
    }

    @Get("getEloByUid")
    async getEloByUid(): Promise<string> {
        const txn = this.crud.getTransaction();
        const result = (await this.dbService.getEloDatumByUid(txn, "0xb")).find_elo[0];
        console.log(result);
        return result;
    }

    @Get("noMoreNulls")
    async noMoreNulls(): Promise<void> {
        const txn = this.crud.getTransaction();
        await this.dbService.noMoreNullTimestamps(txn);
        await txn.commit();
    }

    @Post("morphSkillgroup")
    async morphSkillgroup(@Query('playerId') playerId, @Query('salary') salary, @Query('skillGroup') skillGroup): Promise<void> {
        console.log(JSON.stringify(salary));
        const txn = this.crud.getTransaction();
        await this.dbService.setSalaryAndSkillGroup(txn, playerId, salary, skillGroup);
        await txn.commit();
    }
}
