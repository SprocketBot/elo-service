export function Schema(options?: {name: string;}): ClassDecorator {
    return target => {
        Reflect.defineMetadata("DGRAPHSCHEMA", true, target);
        Reflect.defineMetadata("DGRAPHSCHEMAOPTIONS", options, target);
    };
}
