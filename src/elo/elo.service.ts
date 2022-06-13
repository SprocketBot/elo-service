import { Injectable } from '@nestjs/common';

export interface EloInput {
    oldElo: number;
    goalDiff: number;
    numPlayers: number;
    mvpr: number;
    winProb: number;
    isWin: boolean;
    isScrim: boolean;
}

@Injectable()
export class EloService {
    probabilityOfWin(playerElo:number, opponentElo: number): number {
        return 1.0/(1.0 + Math.pow(10, (opponentElo - playerElo)/400.0));
    }

    fGD(goalDiff: number): number {
        if (goalDiff == 0) return 0.;
        return Math.log10(Math.abs(goalDiff)) + 1.0;
    }

    getKFactors(isScrim: boolean): number {
        return isScrim? 6 : 12;
    }

    newPlayerElo(payload:EloInput):number {
        const winMod = payload.isWin? 1.0 : -1.0;
        const probMod = payload.isWin? (1.0 - payload.winProb) : (0.0 - payload.winProb);
        const gdFac = this.fGD(payload.goalDiff);
        const kFac = this.getKFactors(payload.isScrim);

        return payload.oldElo + (gdFac*kFac*payload.numPlayers*probMod)*(1 + (winMod*(payload.mvpr - (1/payload.numPlayers))));
    }
}
