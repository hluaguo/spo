import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const SPO_DIR = path.join(os.homedir(), ".spo");
export function getConfigPath() {
    return process.env.SPO_CONFIG_PATH || path.join(SPO_DIR, "config.json");
}
export const CONFIG_PATH = getConfigPath();
export function ensureSpoDir() {
    const dir = path.dirname(getConfigPath());
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}
export function saveConfig(config) {
    ensureSpoDir();
    fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), "utf-8");
}
export function loadConfig() {
    try {
        const data = fs.readFileSync(getConfigPath(), "utf-8");
        return JSON.parse(data);
    }
    catch {
        return null;
    }
}
export function getProvider() {
    return loadConfig();
}
