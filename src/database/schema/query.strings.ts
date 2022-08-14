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
