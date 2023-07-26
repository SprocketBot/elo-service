import {Injectable, Logger} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import type {
    DgraphClient, DgraphClientStub, Mutation, Operation, Response,
    Txn, TxnOptions,
} from "dgraph-js";
import dgraph from "dgraph-js";
import {readFileSync} from "fs";

@Injectable()
export class CrudService {
    private readonly logger = new Logger(CrudService.name);

    private clientStub: DgraphClientStub;

    private client: DgraphClient;

    constructor(readonly config: ConfigService) {
        this.logger.debug(config.get<string>("DGRAPH_DATABASE_URL"));
        if (config.get<boolean>("DGRAPH_CLOUD")) {
            this.clientStub = dgraph.clientStubFromCloudEndpoint(
                process.env.DGRAPH_DATABASE_URL!,
                readFileSync("./secret/dgraph-api-key.txt").toString()
                    .trim(),
            );
        } else {
            this.clientStub = new dgraph.DgraphClientStub(
                process.env.DGRAPH_DATABASE_URL,
                dgraph.grpc.credentials.createInsecure(),
            );
        }

        this.client = new dgraph.DgraphClient(this.clientStub);
    }

    /* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */
    getTransaction(opts?: TxnOptions): Txn {
        const output = this.client.newTxn(opts);

        const proxy = new Proxy(output, {
            apply(target: Txn, thisArg: any, args: any[]): unknown {
                this.logger.log({
                    target, thisArg, args,
                });

                return target[thisArg.toString()](...args);
            },
        });

        return proxy;
    }
    /* eslint-enable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */

    async query(txn: Txn, ...rest: Parameters<Txn["query"]>): Promise<Response> {
        return txn.query(...rest);
    }

    async mutation(txn: Txn, mutation: Mutation): Promise<Response> {
        const inner = async (i: number = 0): Promise<Response> => {
            try {
                return await txn.mutate(mutation);
            } catch (e) {
                this.logger.warn(`Error committing mutation: ${e.message}`);
                if (e === dgraph.ERR_ABORTED) {
                    if (i < 5) {
                        await new Promise<void>(r => { setTimeout(r, 500 * i) });
                        return inner(i + 1);
                    }
                    throw new Error("Transaction failed 5 times");
                } else {
                    throw e;
                }
            }
        };

        return inner();
    }

    async alter(op: Operation): Promise<void> {
        await this.client.alter(op);
    }
}
