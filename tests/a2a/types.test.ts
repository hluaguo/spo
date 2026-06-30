import { describe, it, expect } from "vitest"
import type { PAgentCard, P2PMessage, P2PMessageType } from "../../src/a2a/types"

describe("A2A types", () => {
  it("PAgentCard has required fields", () => {
    const card: PAgentCard = {
      id: "p-1",
      name: "Alex",
      description: "Skeptical reactor from urban district",
      district: "urban",
      group: "activists",
      role: "reactor",
      communicationStyle: ["direct"],
      topics: ["economy", "environment"],
      socialBehavior: "responds when directly affected",
    }
    expect(card.id).toBe("p-1")
    expect(card.role).toBe("reactor")
  })

  it("P2PMessage has required fields", () => {
    const msg: P2PMessage = {
      id: "m-1",
      from: "p-1",
      to: "p-2",
      type: "opinion",
      content: "I disagree with the tax increase",
      context: "event-123",
      timestamp: 1000,
    }
    expect(msg.type).toBe("opinion")
    expect(msg.from).toBe("p-1")
  })

  it("P2PMessageType is a union of valid strings", () => {
    const types: P2PMessageType[] = [
      "opinion", "rebuttal", "proposal", "challenge", "support", "question",
    ]
    expect(types).toContain("opinion")
    expect(types).toContain("challenge")
  })
})
