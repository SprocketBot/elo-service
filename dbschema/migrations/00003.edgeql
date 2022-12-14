CREATE MIGRATION m1uqjqzvq5qg4v5ygvh5d2hpuulyabafqw3oxbv2azalg2plhazapq
    ONTO m1bqw7t73utylqvqtfxhwtlvku7qki5e6cb6o4q7ulfam6iugajtuq
{
  ALTER TYPE default::SkillGroup {
      CREATE REQUIRED LINK game -> default::Game {
          SET readonly := true;
          SET REQUIRED USING (SELECT
              default::Game FILTER
                  (.foreignId = 1)
          LIMIT
              1
          );
      };
      CREATE REQUIRED LINK organization -> default::Organization {
          SET readonly := true;
          SET REQUIRED USING (SELECT
              default::Organization FILTER
                  (.foreignId = 1)
          LIMIT
              1
          );
      };
      CREATE CONSTRAINT std::exclusive ON ((.organization, .game, .ordinal));
  };
  ALTER TYPE default::SkillGroupBucket {
      CREATE CONSTRAINT std::exclusive ON ((.skillGroup, .salary));
  };
};
