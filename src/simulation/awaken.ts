import type { P, World, Event } from "../world/types"
import type { ARegistry } from "../a2a/registry"

type SelectFn = (ps: P[], event: Event) => Promise<P[]>

export async function awaken(
  world: World,
  event: Event,
  registry: ARegistry,
  selectPs: SelectFn,
): Promise<P[]> {
  if (world.ps.length === 0) return []

  return selectPs(world.ps, event)
}
