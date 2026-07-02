import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { saveConfig, loadConfig, type ProviderConfig } from "../../provider/config"
import { logger } from "../../lib/logger"

export async function handleProvider(options: CLIOptions, _manager: WorldManager): Promise<void> {
  if (options.command === "provider-current") {
    const config = loadConfig()
    if (!config) {
      logger.info("No provider configured. Run `spo provider set` to configure one.")
    } else {
      logger.info(`Provider: ${config.provider}`)
      if (config.baseUrl) logger.info(`Base URL: ${config.baseUrl}`)
    }
    return
  }

  const [type, keyOrUrl, extraKey, modelArg] = options.args
  if (!type || !keyOrUrl) {
    logger.error("Usage: spo provider set <openai|anthropic|openai-compatible> <api-key> [base-url] [model]")
    process.exit(1)
  }
  let config: ProviderConfig
  if (type === "openai-compatible") {
    config = { provider: "openai-compatible", apiKey: extraKey || "", baseUrl: keyOrUrl, model: modelArg || "" }
  } else if (type === "openai" || type === "anthropic") {
    config = { provider: type, apiKey: keyOrUrl, baseUrl: "", model: extraKey || "" }
  } else {
    logger.error(`Unknown provider: ${type}`)
    process.exit(1)
  }
  saveConfig(config)
  logger.success(`Provider set to ${config.provider}${config.model ? ` (model: ${config.model})` : ""}`)
}
