import { describe, it, expect } from "vitest"
import type { P, World, Event } from "../../src/world/types"

describe("World types", () => {
  it("P has prompt-defined personality fields", () => {
    const p: P = {
      id: "p-1",
      name: "Alex",
      role: "reactor",
      district: "urban",
      group: "activists",
      personality: "You are skeptical of authority",
      perspective: "You believe regulation protects people",
      behavior: "You're quiet but opinionated",
      stance: "opposes tax increase",
      memory: [],
    }
    expect(p.id).toBe("p-1")
    expect(p.stance).toBe("opposes tax increase")
  })

  it("World has districts, groups, ps, timeline", () => {
    const world: World = {
      id: "w-1",
      name: "Small Town USA",
      created: Date.now(),
      districts: [{ id: "d-1", name: "Northside", description: "Working class area" }],
      groups: [{ id: "g-1", name: "Small Business Owners", description: "Local shop owners" }],
      ps: [],
      timeline: [],
      activeTopics: ["economy"],
      history: "",
    }
    expect(world.districts).toHaveLength(1)
    expect(world.ps).toHaveLength(0)
  })

  it("Event has id, type, content, timestamp", () => {
    const event: Event = {
      id: "e-1",
      type: "user-input",
      content: "New tax policy announced",
      timestamp: Date.now(),
    }
    expect(event.type).toBe("user-input")
  })
})
