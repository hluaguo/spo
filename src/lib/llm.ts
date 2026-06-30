import { generateText } from "ai"
import { createProvider, type LLMProvider } from "../provider/provider"
import { loadConfig } from "../provider/config"

export async function callLLM(system: string, prompt: string, model = "gpt-4o-mini"): Promise<string> {
  const config = loadConfig()
  const provider = createProvider(config ?? undefined)
  const { text } = await generateText({
    model: provider.languageModel(model),
    system,
    prompt,
  })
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
