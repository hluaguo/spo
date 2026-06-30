import type { PAgentCard } from "./types";
export declare class ARegistry {
    private cards;
    register(card: PAgentCard): void;
    get(id: string): PAgentCard | null;
    all(): PAgentCard[];
    findByRole(role: string): PAgentCard[];
    findByDistrict(district: string): PAgentCard[];
    findByTopic(topic: string): PAgentCard[];
}
