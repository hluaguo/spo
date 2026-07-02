import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("../../src/provider/config", () => ({
  loadConfig: vi.fn().mockReturnValue({ provider: "openai", apiKey: "sk-test", baseUrl: "", model: "gpt-4o-mini" }),
}))

vi.mock("../../src/provider/provider", () => ({
  createProvider: vi.fn().mockReturnValue({
    languageModel: vi.fn().mockReturnValue({}),
  }),
}))

const mockGenerateText = vi.fn()
vi.mock("ai", () => ({
  generateText: vi.fn((...args: any[]) => {
    mockGenerateText(...args)
    return Promise.resolve({ text: "mocked response" })
  }),
}))

describe("callLLM caching", () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    vi.resetModules()
  })

  it("caches identical calls and returns same result without second API call", async () => {
    const llmModule = await import("../../src/lib/llm")

    mockGenerateText.mockClear()

    const result1 = await llmModule.callLLM("system-prompt", "user-prompt")
    expect(result1).toBe("mocked response")
    expect(mockGenerateText).toHaveBeenCalledTimes(1)

    const result2 = await llmModule.callLLM("system-prompt", "user-prompt")
    expect(result2).toBe("mocked response")
    expect(mockGenerateText).toHaveBeenCalledTimes(1)
  })

  it("calls generateText for different inputs", async () => {
    const llmModule = await import("../../src/lib/llm")
    mockGenerateText.mockClear()

    await llmModule.callLLM("system-a", "prompt-a")
    await llmModule.callLLM("system-b", "prompt-b")
    expect(mockGenerateText).toHaveBeenCalledTimes(2)
  })
})
