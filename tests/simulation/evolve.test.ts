import { describe, it, expect } from "vitest"
import { evolve } from "../../src/simulation/evolve"
import type { P } from "../../src/world/types"
import type { P2PMessage } from "../../src/a2a/types"

describe("evolve", () => {
  it("updates P stances based on messages received", async () => {
    const ps: P[] = [
      { id: "p-1", name: "Alex", role: "reactor", district: "urban", group: "a",
        personality: "easily persuaded", perspective: "open-minded", behavior: "flexible",
        stances: [{ topic: "general", position: "supports tax", confidence: 0.5 }], memory: [] },
    ]
    const messages: P2PMessage[] = [
      { id: "m-1", from: "p-2", to: "p-1", type: "rebuttal",
        content: "Taxes hurt the poor most", context: "e-1", timestamp: 1 },
    ]
    const mockUpdate = async (p: P, msgs: P2PMessage[]) => ({
      ...p,
      stances: [{ topic: "general", position: "opposes tax", confidence: 0.5 }],
      memory: [...p.memory, "Heard argument: taxes hurt the poor"],
    })
    const updated = await evolve(ps, messages, mockUpdate)
    expect(updated[0].stances[0].position).toBe("opposes tax")
    expect(updated[0].memory).toHaveLength(1)
  })
})
