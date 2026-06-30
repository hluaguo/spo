import { generateText, tool } from "ai";
import { createProvider } from "../provider/provider";
import { loadConfig } from "../provider/config";
import { RateLimiter } from "./rate-limiter";
export const rateLimiter = new RateLimiter(5);
export async function callLLM(system, prompt, model) {
    const config = loadConfig();
    const provider = createProvider(config ?? undefined);
    const modelName = model || config?.model || "gpt-4o-mini";
    const { text } = await rateLimiter.acquire(() => generateText({
        model: provider.languageModel(modelName),
        system,
        prompt,
    }));
    return text;
}
export async function callLLMWithTool(system, prompt, toolName, toolDescription, schema, model) {
    const config = loadConfig();
    const provider = createProvider(config ?? undefined);
    const modelName = model || config?.model || "gpt-4o-mini";
    const { toolCalls } = await rateLimiter.acquire(() => generateText({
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
    }));
    const call = toolCalls?.find((tc) => tc.toolName === toolName);
    if (!call)
        throw new Error(`LLM did not call tool "${toolName}"`);
    return call.args;
}
