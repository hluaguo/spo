import type { P, World, Event } from "../world/types";
import type { ARegistry } from "../a2a/registry";
type SelectFn = (ps: P[], event: Event) => Promise<P[]>;
export declare function awaken(world: World, event: Event, registry: ARegistry, selectPs: SelectFn): Promise<P[]>;
export {};
