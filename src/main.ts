import {NestFactory} from "@nestjs/core";

import {AppModule} from "./app.module";

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    await app.listen(3002);
}

// eslint-disable-next-line no-console
bootstrap().catch(console.error);
