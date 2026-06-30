import { describe, it, expect, beforeEach, afterEach } from "vitest"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import { WorldManager } from "../../src/world/manager"
import type { P, Event, Stance } from "../../src/world/types"

describe("WorldManager", () => {
  const testDir = path.join(os.tmpdir(), "spo-worlds-" + Date.now())
  let manager: WorldManager

  beforeEach(() => {
    process.env.SPO_WORLDS_DIR = testDir
    manager = new WorldManager()
  })

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true })
    delete process.env.SPO_WORLDS_DIR
  })

  it("creates and saves a world", () => {
    const world = manager.create("Test Town")
    expect(world.id).toBeTruthy()
    expect(world.name).toBe("Test Town")
    expect(world.ps).toEqual([])

    const loaded = manager.load(world.id)
    expect(loaded?.name).toBe("Test Town")
  })

  it("load returns null for unknown id", () => {
    expect(manager.load("nonexistent")).toBeNull()
  })

  it("lists all worlds", () => {
    manager.create("World A")
    manager.create("World B")
    const list = manager.list()
    expect(list).toHaveLength(2)
  })

  it("adds a P to a world", () => {
    const world = manager.create("Test")
    const p: P = {
      id: "p-1", name: "Alex", role: "reactor",
      district: "urban", group: "activists",
      personality: "test", perspective: "test", behavior: "test",
      stances: [], memory: [],
    }
    manager.addP(world.id, p)
    const loaded = manager.load(world.id)!
    expect(loaded.ps).toHaveLength(1)
    expect(loaded.ps[0].name).toBe("Alex")
  })

  it("removes a P from a world", () => {
    const world = manager.create("Test")
    const p: P = {
      id: "p-1", name: "Alex", role: "reactor",
      district: "urban", group: "activists",
      personality: "test", perspective: "test", behavior: "test",
      stances: [], memory: [],
    }
    manager.addP(world.id, p)
    manager.removeP(world.id, "p-1")
    const loaded = manager.load(world.id)!
    expect(loaded.ps).toHaveLength(0)
  })

  it("adds an event to timeline", () => {
    const world = manager.create("Test")
    const event: Event = { id: "e-1", type: "user-input", content: "tax news", timestamp: 1 }
    manager.addEvent(world.id, event)
    const loaded = manager.load(world.id)!
    expect(loaded.timeline).toHaveLength(1)
    expect(loaded.timeline[0].content).toBe("tax news")
  })

  it("deletes a world", () => {
    const world = manager.create("Test")
    manager.delete(world.id)
    expect(manager.load(world.id)).toBeNull()
    expect(manager.list()).toHaveLength(0)
  })

  it("migrates old stance field to stances on load", () => {
    const world = manager.create("Migrate")
    fs.writeFileSync(
      path.join(testDir, `${world.id}.json`),
      JSON.stringify({
        ...world,
        ps: [{
          id: "p-legacy", name: "Legacy", role: "reactor",
          district: "urban", group: "a",
          personality: "test", perspective: "test", behavior: "test",
          stance: "opposes tax increase",
          memory: [],
        }],
      }, null, 2),
    )
    const loaded = manager.load(world.id)
    expect(loaded).not.toBeNull()
    expect((loaded!.ps[0] as any).stance).toBeUndefined()
    expect(loaded!.ps[0].stances).toHaveLength(1)
    expect(loaded!.ps[0].stances[0].topic).toBe("general")
    expect(loaded!.ps[0].stances[0].position).toBe("opposes tax increase")
    expect(loaded!.ps[0].stances[0].confidence).toBe(0.5)
  })

  it("saves, loads, and lists checkpoints", () => {
    const world = manager.create("Checkpoint Test")
    manager.saveCheckpoint(world, 1)

    const list = manager.listCheckpoints(world.id)
    expect(list).toHaveLength(1)
    expect(list[0].round).toBe(1)

    const loaded = manager.loadCheckpoint(world.id, 1)
    expect(loaded).not.toBeNull()
    expect(loaded?.name).toBe("Checkpoint Test")
  })

  it("saves, loads, and cleans up results", () => {
    const world = manager.create("Results Test")
    const mockResults = [
      { round: 1, opinions: [], messages: [], summary: "Summary Week 1" }
    ]
    manager.saveResults(world.id, mockResults)

    const loaded = manager.loadResults(world.id)
    expect(loaded).toHaveLength(1)
    expect(loaded[0].summary).toBe("Summary Week 1")

    manager.delete(world.id)
    expect(manager.loadResults(world.id)).toHaveLength(0)
  })

  it("lists only main worlds and filters out checkpoints/results files", () => {
    manager.create("Main World A")
    const world = manager.create("Main World B")
    
    // Create dummy checkpoint and results files
    fs.writeFileSync(path.join(testDir, `${world.id}-week-1.json`), "{}")
    fs.writeFileSync(path.join(testDir, `${world.id}-results.json`), "{}")

    const list = manager.list()
    expect(list).toHaveLength(2)
    const names = list.map((w) => w.name)
    expect(names).toContain("Main World A")
    expect(names).toContain("Main World B")
  })
})
