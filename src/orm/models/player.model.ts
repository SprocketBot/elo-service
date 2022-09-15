import {Field, Schema} from "../decorators/decs";

@Schema({name: "abcd"})
export class Player {
    @Field({name: "a"})
    "Player.foreignId": number;

    @Field({name: "b"})
    "Player.skillGroup": number;

    @Field({name: "c"})
    "Player.game": number;

    "Player.organization": number;

    "Player.elo": number;

    "Player.eloData": number[];

    "Player.salary": number;
}
