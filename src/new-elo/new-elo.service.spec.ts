import { Test, TestingModule } from '@nestjs/testing';
import { NewEloService } from './new-elo.service';

describe('NewEloService', () => {
  let service: NewEloService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NewEloService],
    }).compile();

    service = module.get<NewEloService>(NewEloService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
