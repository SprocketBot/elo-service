import { Injectable } from '@nestjs/common';

@Injectable()
export class DatabaseService {
    getEloByPlayerId(id: number):number {
        return 1500;
    }

    setEloByPlayerId(id: number, elo: number):void {
        console.log(`Saving elo ${elo} for player ${id}`);
    }
}
