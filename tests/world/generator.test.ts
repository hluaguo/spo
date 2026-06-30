import { describe, expect, it } from "vitest"
import { loadConfig } from "../../src/provider/config"

const describeIf = loadConfig() ? describe : describe.skip

describeIf("generateWorld (requires LLM)", () => {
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
