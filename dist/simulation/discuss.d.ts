import type { P2PMessage } from "../a2a/types";
import { MessageBus } from "../a2a/bus";
import { ARegistry } from "../a2a/registry";
import type { Opinion } from "./opine";
type DiscussGenerator = (opinions: Opinion[], registry: ARegistry) => Promise<P2PMessage[]>;
export declare function discuss(bus: MessageBus, registry: ARegistry, opinions: Opinion[], context: string, generateResponses: DiscussGenerator): Promise<P2PMessage[]>;
export {};
