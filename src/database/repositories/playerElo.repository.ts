import { Injectable } from "@nestjs/common";
import { CypherStatement, InjectCypher, InjectPersistenceManager, PersistenceManager } from "@liberation-data/drivine";
import { Transactional } from "@liberation-data/drivine";
import { QuerySpecification } from "@liberation-data/drivine";

@Injectable()
export class PlayerEloRepository {
    constructor(
        @InjectPersistenceManager() readonly persistenceManager: PersistenceManager,
        @InjectCypher('/home/jbailey/Workspace/elo-service/src/database/cypher/elobyid') readonly eloById: CypherStatement,

    ){}

    @Transactional()
    async findEloById(id: number) {
        return this.persistenceManager.getOne<number>(
            new QuerySpecification(`MATCH p=(Player {id: ${id}})-[r:ELO_DATA]->(ed) RETURN ed.elo`)
        );
    }
}