CREATE MIGRATION m1kutfekqnjxz4xsp2zavkbtaszisknu3ryudh5fmnefgnh26jrmyq
    ONTO m1uqjqzvq5qg4v5ygvh5d2hpuulyabafqw3oxbv2azalg2plhazapq
{
  ALTER TYPE default::Player {
      CREATE REQUIRED LINK skillGroup -> default::SkillGroup {
          SET REQUIRED USING (SELECT
              default::SkillGroup FILTER
                  (.foreignId = 1)
          LIMIT
              1
          );
      };
  };
};
