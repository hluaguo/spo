import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import type { World, P, Event } from "./types"

function worldsDir(): string {
  return process.env.SPO_WORLDS_DIR || path.join(os.homedir(), ".spo", "worlds")
}

export class WorldManager {
  private ensureDir(): void {
    const dir = worldsDir()
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
  }

  private filePath(id: string): string {
    return path.join(worldsDir(), `${id}.json`)
  }

  create(name: string, seed?: Partial<World>): World {
    this.ensureDir()
    const world: World = {
      id: crypto.randomUUID().slice(0, 8),
      name,
      created: Date.now(),
      districts: seed?.districts ?? [],
      groups: seed?.groups ?? [],
      ps: seed?.ps ?? [],
      timeline: [],
      activeTopics: [],
      history: "",
      ...seed,
    }
    this.save(world)
    return world
  }

  save(world: World): void {
    this.ensureDir()
    fs.writeFileSync(this.filePath(world.id), JSON.stringify(world, null, 2), "utf-8")
  }

  load(id: string): World | null {
    try {
      const data = fs.readFileSync(this.filePath(id), "utf-8")
      const world = JSON.parse(data) as World
      for (const p of world.ps) {
        if ((p as any).stance && !(p as any).stances) {
          (p as any).stances = [{ topic: "general", position: (p as any).stance, confidence: 0.5 }]
          delete (p as any).stance
        }
        if (!(p as any).stances) (p as any).stances = []
      }
      return world
    } catch {
      return null
    }
  }

  list(): { id: string; name: string; created: number; pCount: number }[] {
    this.ensureDir()
    const dir = worldsDir()
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"))
    return files.map((f) => {
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8"))
      return { id: data.id, name: data.name, created: data.created, pCount: data.ps.length }
    })
  }

  addP(worldId: string, p: P): void {
    const world = this.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)
    world.ps.push(p)
    this.save(world)
  }

  removeP(worldId: string, pId: string): void {
    const world = this.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)
    world.ps = world.ps.filter((p) => p.id !== pId)
    this.save(world)
  }

  addEvent(worldId: string, event: Event): void {
    const world = this.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)
    world.timeline.push(event)
    this.save(world)
  }

  delete(id: string): void {
    const filePath = this.filePath(id)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  }
}
