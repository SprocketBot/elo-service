import { Test, TestingModule } from '@nestjs/testing';
import { NewEloController } from './new-elo.controller';

describe('NewEloController', () => {
  let controller: NewEloController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NewEloController],
    }).compile();

    controller = module.get<NewEloController>(NewEloController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
