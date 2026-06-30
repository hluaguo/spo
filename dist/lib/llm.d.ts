export declare function callLLM(system: string, prompt: string, model?: string): Promise<string>;
export declare function callLLMStructured<T>(system: string, prompt: string, model?: string): Promise<T>;
