import { Test, TestingModule } from '@nestjs/testing';
import { EloController } from './elo.controller';
import { EloModule } from './elo.module';
import { EloService } from './elo.service';
import { MockDatabaseService } from '../database/mock.database.service';
import { DatabaseService } from '../database/database.service';

describe('EloController', () => {
  let controller: EloController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [EloModule],
      providers: [
        EloService, 
        {
          provide: DatabaseService,
          useClass: MockDatabaseService,
        }
      ],
      controllers: [EloController],
    }).compile();

    controller = module.get<EloController>(EloController);
  });

  // it('should be defined', () => {
  //   expect(controller).toBeDefined();
  // });
});
