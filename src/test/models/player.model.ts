import {Field} from "../../dgraphorm/decorators/field.decorator";
import {Schema} from "../../dgraphorm/decorators/schema.decorator";

@Schema()
export class Player {
    @Field()
    "foreignId": number;

    @Field()
    "skillGroup": number;

    @Field()
    "game": number;

    @Field()
    "organization": number;

    @Field()
    "elo": number;

    @Field()
    "eloData": number[];

    @Field()
    "salary": number;
}
