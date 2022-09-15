import {Injectable} from "@nestjs/common";

import {InjectRepository} from "../dgraphorm/decorators/inject-repository.decorator";
import {DgraphRepository} from "../dgraphorm/dgraphorm.service";
import {Player} from "./models/player.model";

@Injectable()
export class TestService {
    constructor(@InjectRepository(Player) private readonly playerRepo: DgraphRepository<Player>) {}
}
