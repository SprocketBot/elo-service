export function Field(options?: {name: string;}): PropertyDecorator {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    return (prototype, propertyName) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fields = Reflect.getMetadata("DGRAPHFIELDS", prototype.constructor) as any[] | undefined ?? [];
        fields.push({
            propertyName: propertyName,
            options: options,
            field: `${prototype.constructor.name}.${String(propertyName)}`,
        });

        Reflect.defineMetadata("DGRAPHFIELDS", fields, prototype.constructor);

        return Reflect.metadata("DGRAPHFIELD", `${prototype.constructor.name}.${String(propertyName)}`);
    };
}
