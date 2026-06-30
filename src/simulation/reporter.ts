import type { World } from "../world/types"
import type { Opinion } from "./opine"
import type { P2PMessage } from "../a2a/types"

type ReportGenerator = (context: string) => Promise<string>

export async function report(
  world: Pick<World, "name" | "history" | "activeTopics">,
  opinions: Opinion[],
  messages: P2PMessage[],
  generate: ReportGenerator,
): Promise<string> {
  const context = [
    `World: ${world.name}`,
    `Background: ${world.history}`,
    `Active topics: ${world.activeTopics.join(", ")}`,
    `Opinions this round: ${opinions.length}`,
    `Messages exchanged: ${messages.length}`,
    `Opinion summary: ${opinions.map((o) => `${o.pId} (${o.type}): ${o.content}`).join("\n")}`,
  ].join("\n")

  return generate(context)
}
