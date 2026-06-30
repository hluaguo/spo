import { describe, expect, it, vi } from "vitest"

vi.mock("../../src/lib/llm", () => {
  return {
    callLLMWithTool: vi.fn().mockImplementation(async (system, prompt, toolName, toolDescription, schema) => {
      if (toolName === "createWorld") {
        return {
          name: "Mock Future City",
          description: "A mockup futuristic city state.",
          history: "Mock backstory history.",
          districts: [
            { id: "d1", name: "District 1", description: "First District" },
            { id: "d2", name: "District 2", description: "Second District" },
            { id: "d3", name: "District 3", description: "Third District" },
          ],
          groups: [
            { id: "g1", name: "Group 1", description: "First Group" },
            { id: "g2", name: "Group 2", description: "Second Group" },
            { id: "g3", name: "Group 3", description: "Third Group" },
          ],
        }
      }
      if (toolName === "createAgents") {
        return [
          {
            name: "Mock Agent 1",
            role: "reactor",
            personality: "A mock personality.",
            perspective: "A mock perspective.",
            behavior: "A mock behavior.",
          },
        ]
      }
      return {}
    }),
  }
})

describe("generateWorld", () => {
  it("generates a world from description", async () => {
    const { generateWorld } = await import("../../src/world/generator")
    const { WorldManager } = await import("../../src/world/manager")
    const manager = new WorldManager()
    const world = await generateWorld("a futuristic city state with AI governance", manager, "small")
    expect(world).toBeDefined()
    expect(world.name).toBeTruthy()
    expect(world.districts.length).toBeGreaterThanOrEqual(3)
    expect(world.groups.length).toBeGreaterThanOrEqual(3)
    expect(world.ps.length).toBeGreaterThan(0)
  })
})
