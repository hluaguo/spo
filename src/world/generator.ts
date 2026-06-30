import type { World } from "./types"
import type { WorldManager } from "./manager"

/**
 * Generate a world from a natural-language description.
 * This is a stub — LLM-powered generation will be implemented in a follow-up task.
 */
export async function generateWorld(
  _description: string,
  _manager: WorldManager,
): Promise<World> {
  throw new Error("LLM world generation not yet implemented")
}
