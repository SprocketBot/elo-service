import {Logger} from "@nestjs/common";

export function Schema(options?: {name: string;}): ClassDecorator {
    return target => {
        Reflect.defineMetadata("DGRAPHSCHEMA", true, target);
        Reflect.defineMetadata("DGRAPHSCHEMAOPTIONS", options, target);
    };
}

export function Field(options?: {name: string;}): PropertyDecorator {
    const logger = new Logger(Field.name);

    return (prototype, propertyName) => {
        const other = Reflect.getMetadata("DGRAPHFIELDS", prototype.constructor) as any[] | undefined;

        Reflect.defineMetadata("DGRAPHFIELDS", [options].concat(other ?? []), prototype.constructor);
        
        logger.log(propertyName);
    };
}
