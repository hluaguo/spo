import fs from "node:fs"
import path from "node:path"
import os from "node:os"

const SPO_DIR = path.join(os.homedir(), ".spo")

export function getConfigPath(): string {
  return process.env.SPO_CONFIG_PATH || path.join(SPO_DIR, "config.json")
}

export const CONFIG_PATH = getConfigPath()

export interface ProviderConfig {
  provider: "openai" | "anthropic" | "openai-compatible"
  apiKey: string
  baseUrl: string
  model: string
}

export function ensureSpoDir(): void {
  const dir = path.dirname(getConfigPath())
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

export function saveConfig(config: ProviderConfig): void {
  ensureSpoDir()
  fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), "utf-8")
}

export function loadConfig(): ProviderConfig | null {
  try {
    const data = fs.readFileSync(getConfigPath(), "utf-8")
    return JSON.parse(data) as ProviderConfig
  } catch {
    return null
  }
}

export function getProvider(): ProviderConfig | null {
  return loadConfig()
}
