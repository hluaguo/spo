import { describe, it, expect, beforeEach } from "vitest"
import { ARegistry } from "../../src/a2a/registry"
import type { PAgentCard } from "../../src/a2a/types"

describe("ARegistry", () => {
  let registry: ARegistry
  const card1: PAgentCard = {
    id: "p-1", name: "Alex", description: "Skeptical reactor",
    district: "urban", group: "activists", role: "reactor",
    communicationStyle: ["direct"], topics: ["economy", "tax"],
    socialBehavior: "responds when directly affected",
  }
  const card2: PAgentCard = {
    id: "p-2", name: "Kim", description: "Persuasive politician",
    district: "urban", group: "council", role: "politician",
    communicationStyle: ["persuasive"], topics: ["economy", "education"],
    socialBehavior: "seeks coalitions",
  }
  const card3: PAgentCard = {
    id: "p-3", name: "Jordan", description: "Neutral mediator",
    district: "rural", group: "farmers", role: "mediator",
    communicationStyle: ["analytical"], topics: ["land", "water"],
    socialBehavior: "avoids conflict",
  }

  beforeEach(() => {
    registry = new ARegistry()
  })

  it("registers and retrieves a card", () => {
    registry.register(card1)
    expect(registry.get("p-1")).toEqual(card1)
  })

  it("returns null for unknown id", () => {
    expect(registry.get("p-99")).toBeNull()
  })

  it("returns all registered cards", () => {
    registry.register(card1)
    registry.register(card2)
    expect(registry.all()).toHaveLength(2)
  })

  it("finds cards by role", () => {
    registry.register(card1)
    registry.register(card2)
    registry.register(card3)
    const result = registry.findByRole("reactor")
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe("p-1")
  })

  it("finds cards by district", () => {
    registry.register(card1)
    registry.register(card2)
    registry.register(card3)
    const result = registry.findByDistrict("urban")
    expect(result).toHaveLength(2)
  })

  it("finds cards by topic", () => {
    registry.register(card1)
    registry.register(card2)
    registry.register(card3)
    const result = registry.findByTopic("economy")
    expect(result).toHaveLength(2)
  })
})
