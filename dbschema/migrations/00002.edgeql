CREATE MIGRATION m1bqw7t73utylqvqtfxhwtlvku7qki5e6cb6o4q7ulfam6iugajtuq
    ONTO m1naneapge4cegywmfluwto7nqoiiapmbexlh23qfmhicrn33nvuoa
{
  ALTER TYPE default::Game {
      ALTER PROPERTY foreignId {
          CREATE CONSTRAINT std::exclusive;
      };
  };
  ALTER TYPE default::`Match` {
      ALTER PROPERTY foreignId {
          CREATE CONSTRAINT std::exclusive;
      };
  };
  ALTER TYPE default::Organization {
      ALTER PROPERTY foreignId {
          CREATE CONSTRAINT std::exclusive;
      };
  };
  ALTER TYPE default::Player {
      ALTER PROPERTY foreignId {
          CREATE CONSTRAINT std::exclusive;
      };
  };
  ALTER TYPE default::Round {
      ALTER PROPERTY foreignId {
          CREATE CONSTRAINT std::exclusive;
      };
  };
  ALTER TYPE default::SkillGroup {
      ALTER PROPERTY foreignId {
          CREATE CONSTRAINT std::exclusive;
      };
  };
};
