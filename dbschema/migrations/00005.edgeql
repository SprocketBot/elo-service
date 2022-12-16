CREATE MIGRATION m1idk3qrlmoxdn2qi53quep3glinaw3o6gwfbjsvknrdum2ikogtga
    ONTO m1kutfekqnjxz4xsp2zavkbtaszisknu3ryudh5fmnefgnh26jrmyq
{
  ALTER TYPE default::SkillGroupBucket {
      DROP CONSTRAINT std::exclusive ON ((.skillGroup, .salary));
      ALTER PROPERTY salary {
          SET REQUIRED USING (SELECT
              0
          );
      };
  };
};
