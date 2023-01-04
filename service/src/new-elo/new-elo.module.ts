import {Module} from "@nestjs/common";
import type {Client} from "edgedb";
import createClient from "edgedb";

import {NewEloService} from "./new-elo.service";
import {EdgeDBClient} from "./new-elo.types";
import { NewEloController } from './new-elo.controller';

@Module({
    providers: [
        {
            provide: EdgeDBClient,
            useFactory: async (): Promise<Client> => {
                return createClient();
            },
        },
        NewEloService,
    ],
    controllers: [NewEloController],
})
export class NewEloModule {}
