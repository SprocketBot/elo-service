import {Module} from "@nestjs/common";
import {ConfigModule} from "@nestjs/config";

import {NewEloModule} from "./new-elo/new-elo.module";

@Module({
    imports: [ConfigModule.forRoot({isGlobal: true}), NewEloModule],
})
export class AppModule {}
