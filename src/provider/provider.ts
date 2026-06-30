import { createOpenAI } from "@ai-sdk/openai"
import { createAnthropic } from "@ai-sdk/anthropic"
import type { ProviderConfig } from "./config"

export type LLMProvider = ReturnType<typeof createOpenAI> | ReturnType<typeof createAnthropic>

export function createProvider(config?: ProviderConfig): LLMProvider {
  if (!config) {
    throw new Error("No LLM provider configured. Run `spo provider set` first.")
  }

  switch (config.provider) {
    case "openai":
      return createOpenAI({ apiKey: config.apiKey })
    case "anthropic":
      return createAnthropic({ apiKey: config.apiKey })
    case "openai-compatible":
      return createOpenAI({ baseURL: config.baseUrl, apiKey: config.apiKey })
    default:
      throw new Error(`Unsupported provider: ${config}`)
  }
}
