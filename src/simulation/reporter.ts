import type { P, World } from "../world/types"
import type { Opinion } from "./opine"
import type { P2PMessage } from "../a2a/types"

type ReportGenerator = (context: string) => Promise<string>

export async function report(
  world: Pick<World, "name" | "history" | "activeTopics" | "ps">,
  opinions: Opinion[],
  messages: P2PMessage[],
  generate: ReportGenerator,
): Promise<string> {
  const stanceSummary = world.activeTopics.map((topic) => {
    const stances = world.ps.map((p: P) => {
      const s = p.stances?.find((st) => st.topic === topic)
      return s ? `${p.name}: ${s.position} (${Math.round(s.confidence * 100)}%)` : null
    }).filter(Boolean)
    return `Topic "${topic}":\n${stances.join("\n")}`
  }).join("\n\n")

  const context = [
    `World: ${world.name}`,
    `Background: ${world.history}`,
    `Active topics: ${world.activeTopics.join(", ")}`,
    `Opinions this round: ${opinions.length}`,
    `Messages exchanged: ${messages.length}`,
    `Opinion summary: ${opinions.map((o) => `${o.pId} (${o.type}): ${o.content}`).join("\n")}`,
    stanceSummary ? `\nCurrent stance distribution:\n${stanceSummary}` : "",
  ].join("\n")

  return generate(context)
}
