import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { loadConfig } from "../../provider/config"
import { generateWorld } from "../../world/generator"
import { logger } from "../../lib/logger"

export async function handleGenerate(options: CLIOptions, manager: WorldManager): Promise<void> {
  const config = loadConfig()
  if (!config) {
    logger.error("No LLM provider configured. Run `spo provider set` first.")
    process.exit(1)
  }
  const [description, scaleArg] = options.args
  const scale = scaleArg || options.scale
  const world = await generateWorld(description, manager, scale)
  logger.success(`World "${world.name}" generated (id: ${world.id})`)
  logger.info(`${world.ps.length} Ps across ${world.districts.length} districts, ${world.groups.length} groups`)
}
