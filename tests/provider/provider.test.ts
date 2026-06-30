import { describe, it, expect } from "vitest"
import { createProvider } from "../../src/provider/provider"

describe("Provider", () => {
  it("createProvider throws if no config", () => {
    expect(() => createProvider()).toThrow("No LLM provider configured")
  })

  it("createProvider creates OpenAI provider with config", () => {
    const provider = createProvider({ provider: "openai", apiKey: "sk-test", baseUrl: "" })
    expect(provider).toBeDefined()
  })

  it("createProvider creates openai-compatible provider with baseUrl", () => {
    const provider = createProvider({
      provider: "openai-compatible",
      apiKey: "sk-test",
      baseUrl: "http://localhost:11434/v1",
    })
    expect(provider).toBeDefined()
  })
})
