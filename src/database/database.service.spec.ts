import { DatabaseRegistry, DrivineModule, DrivineModuleOptions } from '@liberation-data/drivine';
import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseService } from './database.service';
import { PlayerEloRepository } from './repositories/playerElo.repository';

describe('DatabaseService', () => {
  let service: DatabaseService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PlayerEloRepository,
        DrivineModule.withOptions(<DrivineModuleOptions>{
          connectionProviders: [DatabaseRegistry.buildOrResolveFromEnv()]
        }),
      ],
      providers: [DatabaseService, PlayerEloRepository],
    }).compile();

    service = module.get<DatabaseService>(DatabaseService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // it('Player id 2599 has 1535.235 elo', async () => {
  //   expect(await service.getEloByPlayerId(2599)).toBe(1535.2359619140625);
  // }, 180000)
});
