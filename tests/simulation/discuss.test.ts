import { describe, it, expect } from "vitest"
import { discuss } from "../../src/simulation/discuss"
import { MessageBus } from "../../src/a2a/bus"
import { ARegistry } from "../../src/a2a/registry"
import { RelationshipGraph } from "../../src/simulation/relationship"
import type { Opinion } from "../../src/simulation/opine"
import type { PAgentCard } from "../../src/a2a/types"

describe("discuss", () => {
  it("fans out opinions and returns response messages", async () => {
    const bus = new MessageBus()
    const registry = new ARegistry()
    registry.register({
      id: "p-1", name: "Alex", description: "reactor",
      district: "urban", group: "a", role: "reactor",
      communicationStyle: ["direct"], topics: ["tax"], socialBehavior: "",
    })
    registry.register({
      id: "p-2", name: "Kim", description: "politician",
      district: "urban", group: "a", role: "politician",
      communicationStyle: ["persuasive"], topics: ["tax"], socialBehavior: "",
    })

    const graph = new RelationshipGraph()
    graph.setAffinity("p-1", "p-2", 1, "agreed")

    const opinions: Opinion[] = [
      { pId: "p-1", content: "Tax increase hurts small business", type: "opinion" },
    ]

    const mockRespond = async (_ctx: { opinions: Opinion[]; registry: ARegistry; graph: RelationshipGraph }) => [
      { id: "m-1", from: "p-2", to: "p-1", type: "rebuttal" as const,
        content: "But it funds schools", context: "e-1", timestamp: 1 },
    ]

    const messages = await discuss(bus, registry, opinions, "e-1", graph, mockRespond)
    expect(messages.length).toBeGreaterThan(0)
    expect(bus.getMessages().length).toBeGreaterThan(0)
  })
})
