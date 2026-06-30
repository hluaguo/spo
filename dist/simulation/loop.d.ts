import { WorldManager } from "../world/manager";
import { type Opinion } from "./opine";
import type { P2PMessage } from "../a2a/types";
export interface RoundResult {
    round: number;
    opinions: Opinion[];
    messages: P2PMessage[];
    summary: string;
}
export declare class Simulation {
    private manager;
    constructor(manager: WorldManager);
    run(worldId: string, eventInput: string, rounds: number): Promise<RoundResult[]>;
}
