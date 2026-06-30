#!/usr/bin/env node
import { parseArgs } from "./cli/commands"
import { WorldManager } from "./world/manager"
import { getPreset } from "./world/presets"
import { Simulation } from "./simulation/loop"
import { saveConfig, loadConfig } from "./provider/config"
import { logger } from "./lib/logger"
import type { ProviderConfig } from "./provider/config"

async function main() {
  const argv = process.argv.slice(2)
  const options = parseArgs(argv)
  const manager = new WorldManager()

  switch (options.command) {
    case "init": {
      const name = options.args[0] || "default"
      const preset = getPreset(name)
      if (preset) {
        const world = manager.create(preset.name, preset)
        logger.success(`World "${world.name}" created from preset (id: ${world.id})`)
        logger.info(`${world.ps.length} Ps across ${world.districts.length} districts`)
      } else {
        const world = manager.create(name)
        logger.success(`World "${world.name}" created (id: ${world.id})`)
        logger.info("No Ps yet. Use a preset or wait for --generate.")
      }
      break
    }
    case "list": {
      const worlds = manager.list()
      if (worlds.length === 0) {
        logger.info("No worlds yet. Run `spo init <name>` to create one.")
      } else {
        for (const w of worlds) {
          logger.info(`${w.id}  ${w.name}  (${w.pCount} Ps, created ${new Date(w.created).toLocaleDateString()})`)
        }
      }
      break
    }
    case "provider-set": {
      const [type, keyOrUrl, extraKey] = options.args
      if (!type || !keyOrUrl) {
        logger.error("Usage: spo provider set <openai|anthropic|openai-compatible> <api-key> [base-url]")
        process.exit(1)
      }
      let config: ProviderConfig
      if (type === "openai-compatible") {
        config = { provider: "openai-compatible", apiKey: extraKey || "", baseUrl: keyOrUrl }
      } else if (type === "openai" || type === "anthropic") {
        config = { provider: type, apiKey: keyOrUrl, baseUrl: "" }
      } else {
        logger.error(`Unknown provider: ${type}`)
        process.exit(1)
      }
      saveConfig(config)
      logger.success(`Provider set to ${type}`)
      break
    }
    case "status": {
      if (!options.world) { logger.error("Usage: spo status <world-id>"); process.exit(1) }
      const world = manager.load(options.world)
      if (!world) { logger.error(`World "${options.world}" not found`); process.exit(1) }
      logger.info(`World: ${world.name}`)
      logger.info(`Ps: ${world.ps.length}`)
      logger.info(`Districts: ${world.districts.length}`)
      logger.info(`Groups: ${world.groups.length}`)
      logger.info(`Events: ${world.timeline.length}`)
      logger.info(`Active topics: ${world.activeTopics.join(", ") || "none"}`)
      break
    }
    case "run": {
      const config = loadConfig()
      if (!config) {
        logger.error("No LLM provider configured. Run `spo provider set` first.")
        process.exit(1)
      }
      const world = manager.load(options.world!)
      if (!world) { logger.error(`World "${options.world}" not found`); process.exit(1) }
      if (world.ps.length === 0) {
        logger.error(`World "${options.world}" has no Ps. Add Ps first or use --generate.`)
        process.exit(1)
      }
      const sim = new Simulation(manager)
      logger.start(`Running ${options.rounds} round(s) on "${world.name}"...`)
      const results = await sim.run(world.id, options.event!, options.rounds)
      for (const r of results) {
        logger.box(`Round ${r.round}`)
        if (r.opinions.length > 0) {
          for (const o of r.opinions.slice(0, 5)) {
            logger.info(`  [${o.pId}] ${o.content.slice(0, 100)}`)
          }
          if (r.opinions.length > 5) logger.info(`  ... and ${r.opinions.length - 5} more`)
        }
        logger.info(`  News: ${r.summary.slice(0, 200)}`)
      }
      break
    }
    default:
      logger.info("spo — Simulated Public Opinion")
      logger.info("Commands:")
      logger.info("  init <name>              Create a new world")
      logger.info("  list                     List worlds")
      logger.info("  <world> <event> [rounds] Run simulation")
      logger.info("  status <world>           Show world details")
      logger.info("  provider set <type> <key> Configure LLM provider")
  }
}

main().catch((err) => logger.error(err))
