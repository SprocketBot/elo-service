import type {TestingModule} from "@nestjs/testing";
import {Test} from "@nestjs/testing";

import {NewEloController} from "./new-elo.controller";
import {NewEloService} from "./new-elo.service";

describe("NewEloController", () => {
    let controller: NewEloController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [NewEloController],
        })
            .useMocker(token => {
                if (token === NewEloService) {
                    return {};
                }
            })
            .compile();

        controller = module.get<NewEloController>(NewEloController);
    });

    it("should be defined", () => {
        expect(controller).toBeDefined();
    });
});
