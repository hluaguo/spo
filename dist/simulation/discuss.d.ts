import type { P2PMessage } from "../a2a/types";
import { MessageBus } from "../a2a/bus";
import { ARegistry } from "../a2a/registry";
import type { Opinion } from "./opine";
import type { RelationshipGraph } from "./relationship";
export interface DiscussContext {
    opinions: Opinion[];
    registry: ARegistry;
    graph: RelationshipGraph;
}
type DiscussGenerator = (context: DiscussContext) => Promise<P2PMessage[]>;
export declare function discuss(bus: MessageBus, registry: ARegistry, opinions: Opinion[], context: string, graph: RelationshipGraph, generateResponses: DiscussGenerator): Promise<P2PMessage[]>;
export {};
