import fs from "node:fs"
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { getStanceSummary } from "../../world/types"
import { logger } from "../../lib/logger"

export async function handleTranscript(options: CLIOptions, manager: WorldManager): Promise<void> {
  if (!options.world) {
    logger.error("Usage: spo transcript <world-id>")
    process.exit(1)
  }
  const world = manager.load(options.world)
  if (!world) {
    logger.error(`World "${options.world}" not found`)
    process.exit(1)
  }
  const outPath = options.args[1] || `${world.name.replace(/\s+/g, "-")}-transcript.md`
  let md = `# ${world.name} — Full Transcript\n\n`
  md += `**Created:** ${new Date(world.created).toLocaleString()}\n\n`
  md += `**Population:** ${world.ps.length} Ps across ${world.districts.length} districts\n\n`
  md += `**Active Topics:** ${world.activeTopics.join(", ") || "none"}\n\n`
  md += `## Agents\n\n`
  for (const p of world.ps) {
    md += `- **${p.id}** (${p.name}): ${p.role} in ${p.district} (${p.group})\n`
    md += `  - Stance: ${getStanceSummary(p.stances)}\n`
    md += `  - Personality: ${p.personality}\n`
  }
  md += `\n## Timeline\n\n`
  if (world.timeline.length === 0) {
    md += "_No events yet._\n"
  } else {
    for (const event of world.timeline) {
      md += `- **[${event.type}]** ${new Date(event.timestamp).toLocaleString()}: ${event.content}\n`
    }
  }
  if (world.history) {
    md += `\n## World History\n\n${world.history}\n`
  }
  fs.writeFileSync(outPath, md, "utf-8")
  logger.success(`Transcript written to ${outPath}`)
}
