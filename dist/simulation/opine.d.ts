import type { P, Event } from "../world/types";
export interface Opinion {
    pId: string;
    content: string;
    type: "opinion" | "rebuttal" | "proposal" | "challenge" | "support" | "question";
}
type OpinionGenerator = (p: P, event: Event, contextMessages: string[], topics: string[]) => Promise<Opinion>;
export declare function opine(ps: P[], event: Event, generateOpinion: OpinionGenerator, contextMessages?: string[]): Promise<Opinion[]>;
export {};
