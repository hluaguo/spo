import { describe, it, expect } from "vitest"
import { report } from "../../src/simulation/reporter"

describe("reporter", () => {
  it("generates a summary of the round", async () => {
    const summary = await report(
      { name: "Test Town", history: "Town is calm", activeTopics: ["tax"], ps: [], timeline: [], id: "", created: 0, districts: [], groups: [] },
      [{ pId: "p-1", content: "I oppose the tax", type: "opinion" }],
      [],
      async () => "This week, opinion split along urban/rural lines. Alex opposed the tax. Debate expected next week.",
    )
    expect(summary).toContain("week")
    expect(summary.length).toBeGreaterThan(20)
  })
})
