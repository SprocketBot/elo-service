import { Injectable } from '@nestjs/common';

@Injectable()
export class EloService {
    probabilityOfWin(playerElo:number, opponentElo: number): number {
        return 1.0/1.0 + Math.pow(10, (opponentElo - playerElo)/400.0);
    }


}
