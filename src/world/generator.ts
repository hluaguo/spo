import type { World, District, Group, P } from "./types"
import type { WorldManager } from "./manager"
import { callLLMStructured } from "../lib/llm"
import { getScale } from "./presets"

interface WorldBlueprint {
  name: string
  description: string
  history: string
  districts: { id?: string; name: string; description: string }[]
  groups: { id?: string; name: string; description: string }[]
}

export async function generateWorld(
  description: string,
  manager: WorldManager,
  scale?: string,
): Promise<World> {
  const scaleConfig = getScale(scale)

  const blueprint = await callLLMStructured<WorldBlueprint>(
    "You are a world builder for a public opinion simulation.",
    `Generate a world based on this description: ${description}`,
  )

  const districts: District[] = blueprint.districts.map((d, i) => ({
    id: d.id || `d-${i + 1}`,
    name: d.name,
    description: d.description,
  }))

  const groups: Group[] = blueprint.groups.map((g, i) => ({
    id: g.id || `g-${i + 1}`,
    name: g.name,
    description: g.description,
  }))

  const ps: P[] = []
  let pIndex = 0
  for (const district of districts) {
    for (const group of groups) {
      const comboPs = await callLLMStructured<{
        name: string; role: string; personality: string;
        perspective: string; behavior: string;
      }[]>(
        "You are a P agent generator.",
        `World: ${blueprint.name} — ${blueprint.description}\nDistrict: ${district.name} (${district.description})\nGroup: ${group.name} (${group.description})\n\nGenerate ${scaleConfig.psPerGroup} P agents with diverse roles. Return a JSON array.`,
      )
      for (const pData of comboPs) {
        pIndex++
        ps.push({
          id: `p-${pIndex}`,
          name: pData.name,
          role: pData.role,
          district: district.id,
          group: group.id,
          personality: pData.personality,
          perspective: pData.perspective,
          behavior: pData.behavior,
          stance: "neutral",
          memory: [],
        })
      }
    }
  }

  const world = manager.create(blueprint.name)
  world.districts = districts
  world.groups = groups
  world.ps = ps
  world.history = blueprint.history
  manager.save(world)
  return world
}
