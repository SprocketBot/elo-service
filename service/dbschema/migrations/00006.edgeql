CREATE MIGRATION m1r4kms2zmrsqtjstuczt3nanvkxiiblljtn4uuvggput53a6jssaq
    ONTO m1idk3qrlmoxdn2qi53quep3glinaw3o6gwfbjsvknrdum2ikogtga
{
  ALTER TYPE default::SkillGroupBucket {
      ALTER PROPERTY salary {
          RESET OPTIONALITY;
      };
  };
};
