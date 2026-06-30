import type { P } from "../world/types";
export declare function loadPromptFragment(relativePath: string): string;
export interface PromptContext {
    worldHistory: string;
    activeTopics: string[];
}
export declare function composePrompt(p: P, context: PromptContext): string;
