import _config from "config";
import {readFileSync} from "fs";

export const config = {
    redis: {
        get port(): number {
            return _config.get<number>("redis.port");
        },
        get host(): string {
            return _config.get<string>("redis.host");
        },
        get password(): string {
            return readFileSync("./secret/redis-password.txt").toString().trim();
        },
        get prefix(): string {
            return _config.get<string>("redis.prefix");
        },
        get secure(): boolean {
            if (_config.has("redis.secure")) return _config.get<boolean>("redis.secure");
            return false;
        },
    },
};
