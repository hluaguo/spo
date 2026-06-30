import { z } from "zod"
import type { World, District, Group, P } from "./types"
import type { WorldManager } from "./manager"
import { callLLMWithTool } from "../lib/llm"
import { getScale } from "./presets"
import { loadPromptFragment } from "../lib/prompt-loader"
import { logger } from "../lib/logger"

const WorldBlueprintSchema = z.object({
  name: z.string().describe("Short name for the world"),
  description: z.string().describe("2-3 sentence world description"),
  history: z.string().describe("Paragraph of backstory"),
  districts: z.array(z.object({
    id: z.string().describe("Short kebab-case id"),
    name: z.string(),
    description: z.string(),
  })).min(3).max(4),
  groups: z.array(z.object({
    id: z.string().describe("Short kebab-case id"),
    name: z.string(),
    description: z.string(),
  })).min(3).max(4),
})

const PAgentSchema = z.object({
  name: z.string().describe("Realistic first name"),
  role: z.enum(["reactor", "debater", "politician", "mediator", "agitator", "analyst", "influencer", "contrarian", "expert", "follower"]),
  personality: z.string().describe("2-sentence personality description"),
  perspective: z.string().describe("2-sentence worldview"),
  behavior: z.string().describe("1-sentence social engagement style"),
})

export async function generateWorld(
  description: string,
  manager: WorldManager,
  scale?: string,
): Promise<World> {
  const scaleConfig = getScale(scale)

  const worldBuilder = loadPromptFragment("system/world-builder.prompt")
  const pBuilder = loadPromptFragment("system/p-builder.prompt")

  const blueprint = await callLLMWithTool(
    worldBuilder.body,
    `Generate a world based on this description: ${description}`,
    "createWorld",
    "Submit the generated world blueprint",
    WorldBlueprintSchema,
  )

  const districts: District[] = blueprint.districts.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
  }))

  const groups: Group[] = blueprint.groups.map((g) => ({
    id: g.id,
    name: g.name,
    description: g.description,
  }))

  const ps: P[] = []
  let pIndex = 0
  for (const district of districts) {
    for (const group of groups) {
      try {
        const comboPs = await callLLMWithTool(
          pBuilder.body,
          `World: ${blueprint.name} — ${blueprint.description}\nDistrict: ${district.name} (${district.description})\nGroup: ${group.name} (${group.description})\n\nGenerate ${scaleConfig.psPerGroup} diverse P agents.`,
          "createAgents",
          "Submit the generated P agents for this district-group combo",
          z.array(PAgentSchema),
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
      } catch (err) {
        logger.warn(`Failed to generate Ps for ${district.name}/${group.name}: ${err}`)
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
