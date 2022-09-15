export function translateToFieldSelect(data: Record<string, boolean | Record<string, boolean>>): string {
    let s = "";

    for (const key of Object.keys(data)) {
        if (data[key] instanceof Object) {
            s += `${key} {\n`;
            s += `${translateToFieldSelect(data[key] as Record<string, boolean | Record<string, boolean>>)}`;
            s += `}`;
        } else {
            s += `${key}\n`;
        }
    }

    return s;
}
