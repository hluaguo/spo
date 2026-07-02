import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { logger } from "../../lib/logger"

export async function handleList(_options: CLIOptions, manager: WorldManager): Promise<void> {
  const worlds = manager.list()
  if (worlds.length === 0) {
    logger.info("No worlds yet. Run `spo init <name>` to create one.")
  } else {
    for (const w of worlds) {
      logger.info(`${w.id}  ${w.name}  (${w.pCount} Ps, created ${new Date(w.created).toLocaleDateString()})`)
    }
  }
}
