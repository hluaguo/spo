import type { World, P, District, Group } from "./types"

export type ScaleLevel = "small" | "medium" | "large"

export interface ScaleConfig {
  psPerGroup: number
}

export const SCALES: Record<ScaleLevel, ScaleConfig> = {
  small:  { psPerGroup: 1 },
  medium: { psPerGroup: 3 },
  large:  { psPerGroup: 5 },
}

export function getScale(level?: string): ScaleConfig {
  if (level && level in SCALES) return SCALES[level as ScaleLevel]
  return SCALES.medium
}

interface Preset extends Partial<World> {
  name: string
  createPsFn: (scale: ScaleConfig) => P[]
}

function createPs(roles: string[], prefix: string, district: string, group: string, count = 3) {
  const names = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Quinn", "Avery", "Sage", "Cameron"]
  const result: P[] = []
  for (let i = 0; i < count; i++) {
    const idx = result.length
    result.push({
      id: `${prefix}-${idx + 1}`,
      name: names[idx % names.length],
      role: roles[idx % roles.length],
      district,
      group,
      personality: [
        "You are skeptical of authority and question all proposals.",
        "You are optimistic and believe in progress through change.",
        "You are cautious and prefer the status quo.",
        "You are passionate and vocal about your beliefs.",
        "You are pragmatic and focus on practical outcomes.",
      ][idx % 5],
      perspective: [
        "You believe economic growth solves most problems.",
        "You believe social equity should be the top priority.",
        "You believe in personal responsibility over government action.",
        "You believe community well-being matters most.",
        "You believe in free markets with reasonable regulation.",
      ][idx % 5],
      behavior: [
        "You speak your mind without hesitation.",
        "You listen more than you speak.",
        "You seek common ground in disagreements.",
        "You enjoy debating opposing views.",
        "You follow your group's consensus.",
      ][idx % 5],
      stance: "neutral",
      memory: [],
    } as P)
  }
  return result
}

export const presets: Preset[] = [
  {
    name: "Small Town USA",
    districts: [
      { id: "d-1", name: "Northside", description: "Working class residential area" },
      { id: "d-2", name: "Downtown", description: "Business and commercial district" },
      { id: "d-3", name: "Southside", description: "Agricultural outskirts" },
    ],
    groups: [
      { id: "g-1", name: "Small Business Owners", description: "Local shop owners and entrepreneurs" },
      { id: "g-2", name: "Teachers Union", description: "Educators and school staff" },
      { id: "g-3", name: "Farmers Association", description: "Agricultural workers and landowners" },
    ],
    createPsFn: (scale) => [
      ...createPs(["reactor", "debater", "politician"], "north", "Northside", "Small Business Owners", scale.psPerGroup),
      ...createPs(["analyst", "mediator", "agitator"], "downtown", "Downtown", "Teachers Union", scale.psPerGroup),
      ...createPs(["contrarian", "follower", "expert"], "south", "Southside", "Farmers Association", scale.psPerGroup),
    ],
  },
  {
    name: "Tech Hub City",
    districts: [
      { id: "d-1", name: "Silicon Heights", description: "Tech campus and startups" },
      { id: "d-2", name: "Old Town", description: "Historic residential district" },
      { id: "d-3", name: "The Stacks", description: "High-density apartment zone" },
    ],
    groups: [
      { id: "g-1", name: "Tech Workers", description: "Engineers and developers" },
      { id: "g-2", name: "Housing Advocates", description: "Rent control and affordable housing" },
      { id: "g-3", name: "Environmental Coalition", description: "Climate and sustainability focus" },
    ],
    createPsFn: (scale) => [
      ...createPs(["influencer", "expert", "reactor"], "silicon", "Silicon Heights", "Tech Workers", scale.psPerGroup),
      ...createPs(["agitator", "mediator", "contrarian"], "old-town", "Old Town", "Housing Advocates", scale.psPerGroup),
      ...createPs(["politician", "analyst", "follower"], "stacks", "The Stacks", "Environmental Coalition", scale.psPerGroup),
    ],
  },
]

export function listPresets(): string[] {
  return presets.map((p) => p.name)
}

export function getPreset(name: string, scale?: string): (Partial<World> & { name: string }) | undefined {
  const normalized = name.toLowerCase().replace(/\s+/g, "-")
  const preset = presets.find((p) => {
    const pn = p.name.toLowerCase().replace(/\s+/g, "-")
    return pn === normalized || pn.startsWith(normalized + "-")
  })
  if (!preset) return undefined
  const scaleConfig = getScale(scale)
  return {
    name: preset.name,
    districts: preset.districts as District[],
    groups: preset.groups as Group[],
    ps: preset.createPsFn(scaleConfig),
  }
}

// Stub for LLM world generation — will be implemented in a follow-up task.
export function generateWorld(_description: string, _manager: unknown): never {
  throw new Error("LLM world generation not yet implemented")
}
