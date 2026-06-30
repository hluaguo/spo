import { describe, it, expect } from "vitest"
import { awaken } from "../../src/simulation/awaken"
import type { World, P, Event } from "../../src/world/types"
import { ARegistry } from "../../src/a2a/registry"
import type { PAgentCard } from "../../src/a2a/types"

describe("awaken", () => {
  it("returns a subset of Ps that react to the event", async () => {
    const world: World = {
      id: "w-1", name: "Test", created: 0,
      districts: [], groups: [],
      ps: [
        { id: "p-1", name: "Alex", role: "reactor", district: "urban", group: "a",
          personality: "skeptical", perspective: "pro-regulation", behavior: "quiet",
          stance: "neutral", memory: [] },
        { id: "p-2", name: "Kim", role: "reactor", district: "rural", group: "b",
          personality: "enthusiastic", perspective: "pro-growth", behavior: "talkative",
          stance: "neutral", memory: [] },
      ],
      timeline: [], activeTopics: [], history: "",
    }
    const event: Event = { id: "e-1", type: "user-input", content: "New tax policy proposed", timestamp: 1 }
    const registry = new ARegistry()
    for (const p of world.ps) {
      registry.register({
        id: p.id, name: p.name, description: p.personality,
        district: p.district, group: p.group, role: p.role,
        communicationStyle: [], topics: ["tax"], socialBehavior: "",
      } as PAgentCard)
    }

    // Mock: pass a function that always returns [all Ps]
    const mockSelect = async () => world.ps
    const result = await awaken(world, event, registry, mockSelect)
    expect(result.length).toBeGreaterThan(0)
    expect(result[0].id).toBeDefined()
  })
})
