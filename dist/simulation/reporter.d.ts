import type { World } from "../world/types";
import type { Opinion } from "./opine";
import type { P2PMessage } from "../a2a/types";
type ReportGenerator = (context: string) => Promise<string>;
export declare function report(world: Pick<World, "name" | "history" | "activeTopics" | "ps">, opinions: Opinion[], messages: P2PMessage[], generate: ReportGenerator): Promise<string>;
export {};
