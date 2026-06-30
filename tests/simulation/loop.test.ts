import { describe, it, expect, vi } from "vitest"
import { Simulation } from "../../src/simulation/loop"
import { WorldManager } from "../../src/world/manager"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"

vi.mock("../../src/lib/llm", () => {
  return {
    rateLimiter: {
      setMaxConcurrent: vi.fn(),
      acquire: vi.fn((fn) => fn()),
    },
    callLLM: vi.fn().mockImplementation(async (system, prompt) => {
      if (system.includes("simulation director")) {
        return JSON.stringify(["p-1"])
      }
      if (system.includes("discussion moderator")) {
        return JSON.stringify([
          { id: "m-1", from: "p-1", to: "p-1", type: "rebuttal", content: "mock debate response" }
        ])
      }
      if (prompt.includes("Has any of your positions changed?")) {
        return JSON.stringify([
          { topic: "New tax policy announced", position: "Support", confidence: 0.8 }
        ])
      }
      if (system.includes("impartial reporter")) {
        return "Mocked round summary"
      }
      return "Mocked response"
    }),
    callLLMWithTool: vi.fn(),
  }
})

describe("Simulation", () => {
  it("runs a full simulation loop", async () => {
    const testDir = path.join(os.tmpdir(), "spo-loop-" + Date.now())
    process.env.SPO_WORLDS_DIR = testDir

    const manager = new WorldManager()
    const sim = new Simulation(manager)
    const world = manager.create("Test Town", {
      districts: [{ id: "d-1", name: "Urban", description: "City" }],
      groups: [{ id: "g-1", name: "Activists", description: "Active" }],
    })
    manager.addP(world.id, {
      id: "p-1", name: "Alex", role: "reactor", district: "Urban", group: "Activists",
      personality: "skeptical", perspective: "pro-regulation", behavior: "quiet",
      stances: [], memory: [],
    })

    const results = await sim.run(world.id, "New tax policy announced", 2)
    expect(results.length).toBe(2)
    expect(results[0].round).toBe(1)
    expect(results[0].summary).toBeTruthy()
    expect(results[1].round).toBe(2)

    fs.rmSync(testDir, { recursive: true, force: true })
    delete process.env.SPO_WORLDS_DIR
  })
})
