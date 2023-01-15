CREATE MIGRATION m1naneapge4cegywmfluwto7nqoiiapmbexlh23qfmhicrn33nvuoa
    ONTO initial
{
  CREATE FUTURE nonrecursive_access_policies;
  CREATE TYPE default::Game {
      CREATE REQUIRED PROPERTY foreignId -> std::int32 {
          SET readonly := true;
      };
  };
  CREATE TYPE default::Organization {
      CREATE REQUIRED PROPERTY foreignId -> std::int32 {
          SET readonly := true;
      };
  };
  CREATE TYPE default::Player {
      CREATE REQUIRED LINK game -> default::Game {
          SET readonly := true;
      };
      CREATE REQUIRED LINK organization -> default::Organization {
          SET readonly := true;
      };
      CREATE REQUIRED PROPERTY elo -> std::float32;
      CREATE REQUIRED PROPERTY foreignId -> std::int32 {
          SET readonly := true;
      };
      CREATE REQUIRED PROPERTY salary -> std::float32;
  };
  CREATE TYPE default::EloPoint {
      CREATE LINK next -> default::EloPoint;
      CREATE REQUIRED LINK player -> default::Player;
      CREATE LINK previous -> default::EloPoint;
      CREATE REQUIRED PROPERTY elo -> std::float32;
      CREATE PROPERTY invalidated -> std::bool;
      CREATE REQUIRED PROPERTY timestamp -> std::datetime;
  };
  CREATE TYPE default::`Match` {
      CREATE REQUIRED PROPERTY foreignId -> std::int32 {
          SET readonly := true;
      };
  };
  CREATE TYPE default::Round {
      CREATE MULTI LINK eloPoints -> default::EloPoint;
      CREATE REQUIRED LINK `match` -> default::`Match`;
      CREATE REQUIRED MULTI LINK blueTeam -> default::Player;
      CREATE REQUIRED MULTI LINK orangeTeam -> default::Player;
      CREATE REQUIRED PROPERTY blueScore -> std::int16;
      CREATE REQUIRED PROPERTY foreignId -> std::int32 {
          SET readonly := true;
      };
      CREATE REQUIRED PROPERTY orangeScore -> std::int16;
  };
  CREATE TYPE default::PlayerStats {
      CREATE REQUIRED LINK player -> default::Player;
      CREATE REQUIRED LINK round -> default::Round;
      CREATE REQUIRED PROPERTY mvpr -> std::float32;
  };
  CREATE TYPE default::SkillGroup {
      CREATE REQUIRED PROPERTY foreignId -> std::int32 {
          SET readonly := true;
      };
      CREATE REQUIRED PROPERTY ordinal -> std::int16;
      CREATE REQUIRED PROPERTY startValues -> tuple<up: std::int32, down: std::int32>;
  };
  CREATE SCALAR TYPE default::RankoutDirection EXTENDING enum<Up, Down>;
  CREATE TYPE default::SkillGroupBucket {
      CREATE REQUIRED LINK skillGroup -> default::SkillGroup;
      CREATE REQUIRED PROPERTY minimum -> std::int32;
      CREATE PROPERTY rankoutDirection -> default::RankoutDirection;
      CREATE PROPERTY rankoutForced -> std::bool;
      CREATE PROPERTY salary -> std::float32;
  };
};
