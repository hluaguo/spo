import type { P, Stance } from "../world/types";
import type { P2PMessage } from "../a2a/types";
export declare function evolve(ps: P[], allMessages: P2PMessage[], updateP: (p: P, relevantMessages: P2PMessage[], currentStances: Stance[]) => Promise<P>): Promise<P[]>;
