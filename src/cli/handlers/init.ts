import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { getPreset } from "../../world/presets"
import { logger } from "../../lib/logger"

export async function handleInit(options: CLIOptions, manager: WorldManager): Promise<void> {
  const name = options.args[0] || "default"
  const preset = getPreset(name, options.scale)
  if (preset) {
    const world = manager.create(preset.name, preset)
    logger.success(`World "${world.name}" created from preset (id: ${world.id})`)
    logger.info(`${world.ps.length} Ps across ${world.districts.length} districts`)
  } else {
    const world = manager.create(name)
    logger.success(`World "${world.name}" created (id: ${world.id})`)
    logger.info("No Ps yet. Use a preset or wait for --generate.")
  }
}
