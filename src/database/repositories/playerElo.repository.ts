import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class PlayerEloRepository {
    private readonly logger = new Logger(PlayerEloRepository.name);

    constructor(

    ){}

    //@Transactional()
    async findEloById(id: number) {
        //const queryString = `MATCH p=(Player {id: ${id}})-[r:ELO_DATA]->(ed) RETURN ed.elo`;
        const queryString = `MATCH p=(Player) LIMIT 10`;
        this.logger.verbose(queryString);
        return [0,1];
    }
}