import {Field} from "../../dgraphorm/decorators/field.decorator";
import {Schema} from "../../dgraphorm/decorators/schema.decorator";

@Schema()
export class Player {
    @Field({name: "hello"})
    foreignId: number;
}
