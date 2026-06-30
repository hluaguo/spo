import type { P } from "../world/types";
export interface PromptFragment {
    metadata: Record<string, unknown>;
    body: string;
}
export declare function parseYamlFrontmatter(content: string): PromptFragment;
export declare function loadPromptFragment(relativePath: string): PromptFragment;
export interface PromptContext {
    worldHistory: string;
    activeTopics: string[];
    stances?: string;
}
export declare function composePrompt(p: P, context: PromptContext): string;
