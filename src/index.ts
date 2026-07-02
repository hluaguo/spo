#!/usr/bin/env node
import { parseArgs } from "./cli/commands"
import { rateLimiter } from "./lib/llm"
import { WorldManager } from "./world/manager"
import { logger } from "./lib/logger"
import {
  handleInit, handleRun, handleGenerate,
  handleList, handleStatus, handleTranscript, handleProvider,
} from "./cli/handlers"

async function main() {
  const argv = process.argv.slice(2)
  const options = parseArgs(argv)
  rateLimiter.setMaxConcurrent(options.concurrency)
  const manager = new WorldManager()

  switch (options.command) {
    case "init":             return handleInit(options, manager)
    case "list":             return handleList(options, manager)
    case "run":              return handleRun(options, manager)
    case "generate":         return handleGenerate(options, manager)
    case "status":           return handleStatus(options, manager)
    case "transcript":       return handleTranscript(options, manager)
    case "provider-current":
    case "provider-set":     return handleProvider(options, manager)
    case "help":
    default:
      logger.info("spo — Simulated Public Opinion")
      logger.info("Commands:")
      logger.info("  init <name>                  Create a new world")
      logger.info("  generate <desc> [scale]      Generate a world from a description")
      logger.info("  list                         List worlds")
      logger.info("  <world> <event> <rounds>      Run simulation")
      logger.info("  <world> <event> <rounds> --out <file>  Run + save transcript")
      logger.info("  transcript <world> [file]     Export world transcript as markdown")
      logger.info("  status <world>               Show world details")
      logger.info("  provider set <type> <key>     Configure LLM provider")
      logger.info("  --concurrency <n>             Set LLM API concurrency (default: 5)")
  }
}

main().catch((err) => logger.error(err))
