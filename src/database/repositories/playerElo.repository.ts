import { Injectable } from "@nestjs/common";
import { CypherStatement, InjectCypher, InjectPersistenceManager, PersistenceManager } from "@liberation-data/drivine";
import { Transactional } from "@liberation-data/drivine";
import { QuerySpecification } from "@liberation-data/drivine";

@Injectable()
export class PlayerEloRepository {
    constructor(
        @InjectPersistenceManager() readonly persistenceManager: PersistenceManager,
        @InjectCypher(__dirname, '../cypher/elobyid') readonly eloById: CypherStatement,

    ){}

    @Transactional()
    async findEloById(id: number) {
        return this.persistenceManager.query(
            new QuerySpecification<number>()
                .withStatement(this.eloById)
                .bind([id])
        )
    }
}