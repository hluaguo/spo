import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { logger } from "../../lib/logger"

export async function handleStatus(options: CLIOptions, manager: WorldManager): Promise<void> {
  if (!options.world) {
    logger.error("Usage: spo status <world-id>")
    process.exit(1)
  }
  const world = manager.load(options.world)
  if (!world) {
    logger.error(`World "${options.world}" not found`)
    process.exit(1)
  }
  logger.info(`World: ${world.name}`)
  logger.info(`Ps: ${world.ps.length}`)
  logger.info(`Districts: ${world.districts.length}`)
  logger.info(`Groups: ${world.groups.length}`)
  logger.info(`Events: ${world.timeline.length}`)
  logger.info(`Active topics: ${world.activeTopics.join(", ") || "none"}`)
}
