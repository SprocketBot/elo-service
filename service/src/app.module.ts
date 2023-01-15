import {Module} from "@nestjs/common";
import {ConfigModule} from "@nestjs/config";

import {EloModule} from "./elo/elo.module";

@Module({
    imports: [ConfigModule.forRoot({isGlobal: true}), EloModule],
})
export class AppModule {}
