import { createOpenAI } from "@ai-sdk/openai";
import type { ProviderConfig } from "./config";
export type LLMProvider = ReturnType<typeof createOpenAI>;
export declare function createProvider(config?: ProviderConfig): LLMProvider;
