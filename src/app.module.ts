import {Module} from "@nestjs/common";
import {ConfigModule} from "@nestjs/config";

import {AppController} from "./app.controller";
import {AppService} from "./app.service";
import {DatabaseModule} from "./database/database.module";
import {EloModule} from "./elo/elo.module";
import {TestModule} from "./test/test.module";

@Module({
    imports: [
        ConfigModule.forRoot({isGlobal: true}),
        EloModule,
        DatabaseModule,
        TestModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
