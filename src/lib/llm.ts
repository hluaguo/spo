import { generateText, tool } from "ai"
import { createProvider, type LLMProvider } from "../provider/provider"
import { loadConfig } from "../provider/config"
import { RateLimiter } from "./rate-limiter"
import type { ZodType } from "zod"

export const rateLimiter = new RateLimiter(5)

interface CacheEntry {
  text: string
  at: number
}

const responseCache = new Map<string, CacheEntry>()
const CACHE_MAX = 500
const CACHE_TTL = 5 * 60 * 1000

export async function callLLM(system: string, prompt: string, model?: string): Promise<string> {
  const key = `${model || ""}|${system}|${prompt}`
  const hit = responseCache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL) {
    return hit.text
  }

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

  if (responseCache.size >= CACHE_MAX) {
    const first = responseCache.keys().next().value
    if (first !== undefined) responseCache.delete(first)
  }
  responseCache.set(key, { text, at: Date.now() })

  return text
}

export async function callLLMWithTool<T>(
  system: string,
  prompt: string,
  toolName: string,
  toolDescription: string,
  schema: ZodType<T>,
  model?: string,
): Promise<T> {
  const config = loadConfig()
  const provider = createProvider(config ?? undefined)
  const modelName = model || config?.model || "gpt-4o-mini"
  const { toolCalls } = await rateLimiter.acquire(() =>
    generateText({
      model: provider.languageModel(modelName),
      system,
      prompt,
      tools: {
        [toolName]: tool({
          description: toolDescription,
          parameters: schema,
        }),
      },
      maxSteps: 2,
    }),
  )
  const call = toolCalls?.find((tc) => tc.toolName === toolName)
  if (!call) throw new Error(`LLM did not call tool "${toolName}"`)
  return call.args as T
}
