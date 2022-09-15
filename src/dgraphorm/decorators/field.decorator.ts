export function Field(options?: {name: string;}): PropertyDecorator {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    return (prototype, propertyName) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const other = Reflect.getMetadata("DGRAPHFIELDS", prototype.constructor) as any[] | undefined;

        Reflect.defineMetadata("DGRAPHFIELDS", [options].concat(other ?? []), prototype.constructor);
    };
}
