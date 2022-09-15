/* eslint-disable no-console */
import type {DynamicModule} from "@nestjs/common";
import {Module} from "@nestjs/common";
import {
    clientStubFromCloudEndpoint,
    DgraphClient,
    DgraphClientStub,
    grpc,
} from "dgraph-js";

import {DgraphRepository} from "./dgraphorm.service";
import type {Class} from "./dgraphorm.types";

@Module({})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class DgraphOrmModule {
    static forRoot(options: {
        useCloud?: boolean;
        connectionUrl: string;
        connectionApiKey?: string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        entities: Array<new (...args: any[]) => {}>;
    }): DynamicModule {
        const entities = options.entities.map(e => {
            console.log(Reflect.getMetadata("DGRAPHSCHEMA", e));
            console.log(Reflect.getMetadata("DGRAPHSCHEMAOPTIONS", e));
            console.log(Reflect.getMetadata("DGRAPHFIELDS", e));
        
            return {
                provide: e.name,
                // @ts-expect-error Make it work!
                useFactory: async (): Promise<DgraphRepository<Class<typeof e>>> => new DgraphRepository<Class<typeof e>>(e),
            };
        });

        return {
            module: DgraphOrmModule,
            providers: [
                {
                    provide: "DGRAPH_CLIENT",
                    useFactory: async (): Promise<DgraphClient> => {
                        let clientStub: DgraphClientStub;

                        if (options?.useCloud) {
                            if (!options.connectionApiKey) throw new Error("No api key provided");
                            clientStub = clientStubFromCloudEndpoint(options.connectionUrl, options.connectionApiKey);
                        } else {
                            clientStub = new DgraphClientStub(options.connectionUrl, grpc.credentials.createInsecure());
                        }
                
                        return new DgraphClient(clientStub);
                    },
                },
                ...entities,
            ],
            exports: [
                ...entities,
            ],
        };
    }
}
