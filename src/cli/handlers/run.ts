import fs from "node:fs"
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { loadConfig } from "../../provider/config"
import { Simulation } from "../../simulation/loop"
import { logger } from "../../lib/logger"
import { startTUI } from "../../tui"

export async function handleRun(options: CLIOptions, manager: WorldManager): Promise<void> {
  const config = loadConfig()
  if (!config) {
    logger.error("No LLM provider configured. Run `spo provider set` first.")
    process.exit(1)
  }

  if (options.tui) {
    const worldId = options.world || null
    await startTUI(worldId, options.event || null)
    return
  }

  if (!options.world) {
    logger.error("Usage: spo <world-id> <event-topic> <rounds>")
    process.exit(1)
  }

  const world = manager.load(options.world)
  if (!world) {
    logger.error(`World "${options.world}" not found`)
    process.exit(1)
  }
  if (world.ps.length === 0) {
    logger.error(`World "${options.world}" has no Ps. Add Ps first or use --generate.`)
    process.exit(1)
  }

  const sim = new Simulation(manager)
  logger.start(`Running ${options.rounds} round(s) on "${world.name}"...`)
  const results = await sim.run(world.id, options.event!, options.rounds)

  let md = ""
  for (const r of results) {
    logger.box(`Round ${r.round}`)
    md += `## Round ${r.round}\n\n`
    if (r.opinions.length > 0) {
      for (const o of r.opinions) {
        logger.info(`[${o.pId}] (${o.type}) ${o.content}`)
        md += `- **${o.pId}** (${o.type}): ${o.content}\n`
      }
    } else {
      logger.info("  No opinions this round.")
    }
    if (r.messages.length > 0) {
      logger.info("── Debate ──")
      md += `\n### Debate\n\n`
      for (const m of r.messages) {
        logger.info(`  ${m.from} → ${m.to}: ${m.content}`)
        md += `- **${m.from}** → ${m.to}: ${m.content}\n`
      }
    }
    md += `\n### Summary\n\n${r.summary}\n\n`
    logger.info(`\nNews: ${r.summary}`)
  }

  if (options.outPath) {
    fs.writeFileSync(options.outPath, `# ${world.name}: ${options.event}\n\n${md}`, "utf-8")
    logger.success(`Transcript saved to ${options.outPath}`)
  }
}
