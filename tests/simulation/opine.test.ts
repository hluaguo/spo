import { describe, it, expect } from "vitest"
import { opine, type Opinion } from "../../src/simulation/opine"
import type { P, Event } from "../../src/world/types"

describe("opine", () => {
  it("generates opinions for awakened Ps", async () => {
    const ps: P[] = [
      { id: "p-1", name: "Alex", role: "reactor", district: "urban", group: "a",
        personality: "skeptical", perspective: "pro-regulation", behavior: "quiet",
        stance: "neutral", memory: [] },
    ]
    const event: Event = { id: "e-1", type: "user-input", content: "Tax increase", timestamp: 1 }
    const mockGenerate = async (p: P, ev: Event) => ({
      pId: p.id,
      content: "I oppose tax increases",
      type: "opinion" as const,
    })
    const results = await opine(ps, event, mockGenerate)
    expect(results).toHaveLength(1)
    expect(results[0].pId).toBe("p-1")
    expect(results[0].content).toBeTruthy()
  })
})
