module default {
    type Game {
        required property foreignId -> int32 {
            readonly := true;
            constraint exclusive;
        }
    }

    type Organization {
        required property foreignId -> int32 {
            readonly := true;
            constraint exclusive;
        }
    }
    
    type SkillGroup {
        required property foreignId -> int32 {
            readonly := true;
            constraint exclusive;
        }
        required link organization -> Organization {
            readonly := true;
        }
        required link game -> Game {
            readonly := true;
        }
        required property ordinal -> int16;
        required property startValues -> tuple<up: int32, down: int32>;

        constraint exclusive on ((.organization, .game, .ordinal))
    }

    scalar type RankoutDirection extending enum<Up, Down>;

    type SkillGroupBucket {
        required link skillGroup -> SkillGroup;
        required property minimum -> int32;
        property salary -> float32;
        property rankoutDirection -> RankoutDirection;
        property rankoutForced -> bool;

        constraint exclusive on ((.skillGroup, .salary));
    }

    type Player {
        required property foreignId -> int32 {
            readonly := true;
            constraint exclusive;
        }
        required link organization -> Organization {
            readonly := true;
        }
        required link game -> Game {
            readonly := true;
        }
        required link skillGroup -> SkillGroup;
        required property elo -> float32;
        required property salary -> float32;
    }

    type EloPoint {
        required link player -> Player;
        required property elo -> float32;
        required property timestamp -> datetime;
        property invalidated -> bool;
        link previous -> EloPoint;
        link next -> EloPoint;
    }

    type `Match` {
        required property foreignId -> int32 {
            readonly := true;
            constraint exclusive;
        }
    }

    type Round {
        required property foreignId -> int32 {
            readonly := true;
            constraint exclusive;
        }
        required link `match` -> `Match`;
        required multi link blueTeam -> Player;
        required multi link orangeTeam -> Player;
        required property orangeScore -> int16;
        required property blueScore -> int16;
        multi link eloPoints -> EloPoint;
    }

    type PlayerStats {
        required link round -> Round;
        required link player -> Player;
        required property mvpr -> float32;
    }
}
