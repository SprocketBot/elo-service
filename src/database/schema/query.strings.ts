export const playerById =   `{
                    find_player(func: eq(id, {id})) {
                        uid
                    }
                }`;

export const eloDatumByUid = `{
  find_elodatum(func: uid(0xfffd8d6ab2729aef)) {
    player
    elo
    timestamp
    next
    previous
  }
}`;

export const eloDatumByType = `{
  find_elodatum(func: eq(dgraph.type, "EloDatum")) {
    player
    elo
    timestamp
    next
    previous
  }
}`;

const roundsForNCPs = `{
              find_roundMetadata(func: eq(Round.id, 1)) {
                uid
                Round.id
                Round.orangeWon
                Round.scoreOrange
                Round.scoreBlue
                Round.timestamp
                Round.blue {
                    PlayerStats.id
                    PlayerStats.player
                    PlayerStats.team
                    PlayerStats.mvpr
                }
                Round.orange {
                    PlayerStats.id
                    PlayerStats.player
                    PlayerStats.team
                    PlayerStats.mvpr
                }
                Round.gameMode
                Round.isScrim
                Round.elodata {
                  uid
                  EloDatum.elo
                  EloDatum.invalidated
                }
              }
            }`;
