import { RateLimiter } from "./rate-limiter";
import type { ZodType } from "zod";
export declare const rateLimiter: RateLimiter;
export declare function callLLM(system: string, prompt: string, model?: string): Promise<string>;
export declare function callLLMWithTool<T>(system: string, prompt: string, toolName: string, toolDescription: string, schema: ZodType<T>, model?: string): Promise<T>;
