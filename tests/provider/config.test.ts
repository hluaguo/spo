import { describe, it, expect, beforeEach, afterEach } from "vitest"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import { loadConfig, saveConfig, getProvider, CONFIG_PATH } from "../../src/provider/config"

describe("Provider config", () => {
  const testDir = path.join(os.tmpdir(), "spo-test-" + Date.now())
  const testConfigPath = path.join(testDir, "spo-config.json")

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true })
    process.env.SPO_CONFIG_PATH = testConfigPath
  })

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true })
    delete process.env.SPO_CONFIG_PATH
  })

  it("loadConfig returns null when no config exists", () => {
    expect(loadConfig()).toBeNull()
  })

  it("saveConfig writes and loadConfig reads back", () => {
    const config = { provider: "openai", apiKey: "sk-test", baseUrl: "", model: "" }
    saveConfig(config)
    const loaded = loadConfig()
    expect(loaded).toEqual(config)
  })

  it("getProvider returns config values", () => {
    const config = { provider: "anthropic", apiKey: "sk-ant-test", baseUrl: "", model: "" }
    saveConfig(config)
    const result = getProvider()
    expect(result?.provider).toBe("anthropic")
    expect(result?.apiKey).toBe("sk-ant-test")
  })
})
