import fs from "node:fs"
import path from "node:path"
import os from "node:os"

const SPO_DIR = path.join(os.homedir(), ".spo")
export const CONFIG_PATH = process.env.SPO_CONFIG_PATH || path.join(SPO_DIR, "config.json")

export interface ProviderConfig {
  provider: "openai" | "anthropic" | "openai-compatible"
  apiKey: string
  baseUrl: string
  model: string
}

export function ensureSpoDir(): void {
  if (!fs.existsSync(SPO_DIR)) {
    fs.mkdirSync(SPO_DIR, { recursive: true })
  }
}

export function saveConfig(config: ProviderConfig): void {
  ensureSpoDir()
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8")
}

export function loadConfig(): ProviderConfig | null {
  try {
    const data = fs.readFileSync(CONFIG_PATH, "utf-8")
    return JSON.parse(data) as ProviderConfig
  } catch {
    return null
  }
}

export function getProvider(): ProviderConfig | null {
  return loadConfig()
}
