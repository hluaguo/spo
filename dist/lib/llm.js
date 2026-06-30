import { generateText } from "ai";
import { createProvider } from "../provider/provider";
import { loadConfig } from "../provider/config";
export async function callLLM(system, prompt, model = "gpt-4o-mini") {
    const config = loadConfig();
    const provider = createProvider(config ?? undefined);
    const { text } = await generateText({
        model: provider.languageModel(model),
        system,
        prompt,
    });
    return text;
}
export async function callLLMStructured(system, prompt, model = "gpt-4o-mini") {
    const text = await callLLM(system, prompt, model);
    try {
        return JSON.parse(text);
    }
    catch {
        throw new Error(`LLM returned non-JSON: ${text.slice(0, 200)}`);
    }
}
