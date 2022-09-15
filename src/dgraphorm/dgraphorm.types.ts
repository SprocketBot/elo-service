export type SelectFieldsOptions<T> = {
    [K in keyof T]: boolean | SelectFieldsOptions<T[keyof T]>;
};

export type SelectWhereOptions<T> = {
    [K in keyof T]: K | SelectWhereOptions<T[keyof T]>;
};

export interface FindOneOptions<T> {
    where: Partial<SelectWhereOptions<T>>;
    fields: Partial<SelectFieldsOptions<T>>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Class<T> = new (...args: any[]) => T;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type UClass = new (...args: any[]) => {};
