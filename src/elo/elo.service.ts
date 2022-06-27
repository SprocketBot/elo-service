import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { EloInput, GameMode, SeriesStatsPayload } from './elo.types';

@Injectable()
export class EloService {
    constructor(private readonly dbService: DatabaseService) { }

    probabilityOfWin(playerElo: number, opponentElo: number): number {
        return 1.0 / (1.0 + Math.pow(10, (opponentElo - playerElo) / 400.0));
    }

    fGD(goalDiff: number): number {
        if (goalDiff == 0) return 0.;
        return Math.log10(Math.abs(goalDiff)) + 1.0;
    }

    getKFactors(isScrim: boolean): number {
        return isScrim ? 6 : 12;
    }

    newPlayerElo(payload: EloInput): number {
        const winMod = payload.isWin ? 1.0 : -1.0;
        const probMod = payload.isWin ? (1.0 - payload.winProb) : (0.0 - payload.winProb);
        const gdFac = this.fGD(payload.goalDiff);
        const kFac = this.getKFactors(payload.isScrim);

        return payload.oldElo + (gdFac * kFac * payload.numPlayers * probMod) * (1 + (winMod * (payload.mvpr - (1 / payload.numPlayers))));
    }

    processSeries(payload: SeriesStatsPayload): void {

        payload.gameStats.forEach(gs => {
            // bs code, just wireframing here
            // Get all players
            const allPlayers = [...gs.orange, ...gs.blue];
            const orangeElos: Array<number> = gs.orange.map(p => this.dbService.getEloByPlayerId(p.id));
            const blueElos: Array<number> = gs.blue.map(p => this.dbService.getEloByPlayerId(p.id));
            const avgOrangeElo = orangeElos.reduce((a, b) => a + b, 0) / orangeElos.length || 0;
            const avgBlueElo = blueElos.reduce((a, b) => a + b, 0) / blueElos.length || 0;
            const orangeMVPRs: Array<number> = gs.orange.map(p => p.mvpr);
            const blueMVPRs: Array<number> = gs.blue.map(p => p.mvpr);
            const allMVPRs: Array<number> = [...orangeMVPRs, ...blueMVPRs];

            const winProbs = [this.probabilityOfWin(avgOrangeElo, avgBlueElo),
            this.probabilityOfWin(avgBlueElo, avgOrangeElo)]; // would be cool to broadcast this to the same length
            const allElos = [...orangeElos, ...blueElos];
            const numPlayers = payload.gameMode === GameMode.DOUBLES ? 2 : 3;
            const gd = gs.orangeGoals - gs.blueGoals;

            // build stats objects
            // need to test for off by one
            let inputs: Array<EloInput>;
            for (var i = 0; i < allElos.length; i++) {
                inputs.push({
                    oldElo: allElos[i],
                    goalDiff: (i < numPlayers)? gd : - gd,
                    numPlayers: numPlayers,
                    mvpr: allMVPRs[i],
                    winProb: (i < numPlayers)? winProbs[0] : winProbs[1], 
                    isWin: (i < numPlayers)? gs.orangeWon : !gs.orangeWon,
                    isScrim: payload.isScrim,
                })
            }

            // Calculate new elos for each player
            const newElos = inputs.map(i => this.newPlayerElo(i));

            // And save them to the database
            for (var i = 0; i < allPlayers.length; i++) {
                this.dbService.setEloByPlayerId(allPlayers[i].id, newElos[i]);
            }

            // Left to do: 
            // - Save elo inputs with proper relation
            // - Save Series stats with proper relation to elo inputs
            // - (in dbService) make sure new elo save isn't an overwrite, but
            //   an append to a history
        })
    }
}
