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

            {"data":
            {"find_roundMetadata":
            [{"uid":"0x9c45",
"Round.id":1,
"Round.orangeWon":true,
"Round.scoreOrange":2,
"Round.scoreBlue":1,
"Round.timestamp":"2022-10-02T01:47:18.21Z",
"Round.gameMode":0,
"Round.isScrim":true,
"Round.elodata":[{"uid":"0x9c41",
"EloDatum.elo":1446.063757,
"EloDatum.invalidated":true},
{"uid":"0x9c42",
"EloDatum.elo":1537.768800},
{"uid":"0x9c43",
"EloDatum.elo":1453.877133},
{"uid":"0x9c44",
"EloDatum.elo":1310.997164}]}]},
"extensions":{"server_latency":{"parsing_ns":59694,
"processing_ns":726462,
"encoding_ns":91794,
"assign_timestamp_ns":433135,
"total_ns":1393394},
"txn":{"start_ts":10026},
"metrics":{"num_uids":{"EloDatum.elo":4,
"EloDatum.invalidated":4,
"PlayerStats.id":4,
"PlayerStats.mvpr":4,
"PlayerStats.player":4,
"PlayerStats.team":4,
"Round.blue":1,
"Round.elodata":1,
"Round.gameMode":1,
"Round.id":1,
"Round.isScrim":1,
"Round.orange":1,
"Round.orangeWon":1,
"Round.scoreBlue":1,
"Round.scoreOrange":1,
"Round.timestamp":1,
"_total":39,
"uid":5}}}}
            
{"data":{"find_roundMetadata":[{"uid":"0x9c4e","Round.id":2,"Round.elodata":[{"uid":"0x9c4a","EloDatum.elo":1446.063757,"EloDatum.invalidated":true},{"uid":"0x9c4b","EloDatum.elo":1537.768800},{"uid":"0x9c4c","EloDatum.elo":1453.877133},{"uid":"0x9c4d","EloDatum.elo":1310.997164}]}]},"extensions":{"server_latency":{"parsing_ns":30468,"processing_ns":326372,"encoding_ns":34154,"assign_timestamp_ns":475976,"total_ns":932525},"txn":{"start_ts":10027},"metrics":{"num_uids":{"EloDatum.elo":4,"EloDatum.invalidated":4,"Round.elodata":1,"Round.id":1,"_total":15,"uid":5}}}}

{"data":{"find_roundMetadata":[{"uid":"0x9c5b","Round.id":3,"Round.elodata":[{"uid":"0x9c53","EloDatum.elo":1446.063757,"EloDatum.invalidated":true},{"uid":"0x9c54","EloDatum.elo":1537.768800},{"uid":"0x9c55","EloDatum.elo":1453.877133},{"uid":"0x9c56","EloDatum.elo":1310.997164}]}]},"extensions":{"server_latency":{"parsing_ns":54703,"processing_ns":490351,"encoding_ns":32632,"assign_timestamp_ns":380574,"total_ns":1027456},"txn":{"start_ts":10028},"metrics":{"num_uids":{"EloDatum.elo":4,"EloDatum.invalidated":4,"Round.elodata":1,"Round.id":1,"_total":15,"uid":5}}}}