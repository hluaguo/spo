import { generateText } from "ai"
import { createProvider, type LLMProvider } from "../provider/provider"
import { loadConfig } from "../provider/config"
import { RateLimiter } from "./rate-limiter"

export const rateLimiter = new RateLimiter(5)

export async function callLLM(system: string, prompt: string, model?: string): Promise<string> {
  const config = loadConfig()
  const provider = createProvider(config ?? undefined)
  const modelName = model || config?.model || "gpt-4o-mini"
  const { text } = await rateLimiter.acquire(() =>
    generateText({
      model: provider.languageModel(modelName),
      system,
      prompt,
    }),
  )
  return text
}

export async function callLLMStructured<T>(system: string, prompt: string, model = "gpt-4o-mini"): Promise<T> {
  const text = await callLLM(system, prompt, model)
  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error(`LLM returned non-JSON: ${text.slice(0, 200)}`)
  }
}
