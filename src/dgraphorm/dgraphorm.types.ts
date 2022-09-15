export type SelectFieldsOptions<T> = {
    [K in keyof T]?: boolean | SelectFieldsOptions<T[keyof T]>;
};

export type SelectWhereOptions<T> = {
    [K in keyof T]?: K | SelectWhereOptions<T[keyof T]>;
};
