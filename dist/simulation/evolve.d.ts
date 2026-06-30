import type { P } from "../world/types";
import type { P2PMessage } from "../a2a/types";
type EvolveFn = (p: P, relevantMessages: P2PMessage[]) => Promise<P>;
export declare function evolve(ps: P[], allMessages: P2PMessage[], updateP: EvolveFn): Promise<P[]>;
export {};
