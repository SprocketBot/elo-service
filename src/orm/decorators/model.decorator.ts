export const Model = () => <T extends new (...args: any[]) => {}>(constructor: T): T => {
    Reflect.defineMetadata("MODEL", "yes", constructor);
    return constructor;
};

export const Field = (s: string) => <T extends Object>(target: T, key: keyof T): any => {
    console.log(target.constructor, key);

    const old = Reflect.getMetadata("FIELD", target.constructor);
    const neww = [s].concat(old ?? []);

    Reflect.defineMetadata("FIELD", neww, target.constructor);
    return Reflect.metadata("FIELD", s);
};
  
