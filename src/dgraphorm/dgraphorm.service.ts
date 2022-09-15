import {Injectable} from "@nestjs/common";

@Injectable()
export class DgraphormService {}

@Injectable()
export abstract class DgraphRepository<T> {
    constructor(private readonly consr: T) {}
}
