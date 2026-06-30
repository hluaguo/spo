import type { World } from "./types"

interface Preset extends Partial<World> {
  name: string
}

function createPs(roles: string[], prefix: string, district: string, group: string) {
  return roles.map((role, i) => ({
    id: `${prefix}-${i + 1}`,
    name: ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Quinn", "Avery", "Sage", "Cameron"][i % 10],
    role,
    district,
    group,
    personality: [
      "You are skeptical of authority and question all proposals.",
      "You are optimistic and believe in progress through change.",
      "You are cautious and prefer the status quo.",
      "You are passionate and vocal about your beliefs.",
      "You are pragmatic and focus on practical outcomes.",
    ][i % 5],
    perspective: [
      "You believe economic growth solves most problems.",
      "You believe social equity should be the top priority.",
      "You believe in personal responsibility over government action.",
      "You believe community well-being matters most.",
      "You believe in free markets with reasonable regulation.",
    ][i % 5],
    behavior: [
      "You speak your mind without hesitation.",
      "You listen more than you speak.",
      "You seek common ground in disagreements.",
      "You enjoy debating opposing views.",
      "You follow your group's consensus.",
    ][i % 5],
    stance: "neutral",
    memory: [],
  }))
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
    ps: [
      ...createPs(["reactor", "debater", "politician"], "north", "Northside", "Small Business Owners"),
      ...createPs(["analyst", "mediator", "agitator"], "downtown", "Downtown", "Teachers Union"),
      ...createPs(["contrarian", "follower", "expert"], "south", "Southside", "Farmers Association"),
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
    ps: [
      ...createPs(["influencer", "expert", "reactor"], "silicon", "Silicon Heights", "Tech Workers"),
      ...createPs(["agitator", "mediator", "contrarian"], "old-town", "Old Town", "Housing Advocates"),
      ...createPs(["politician", "analyst", "follower"], "stacks", "The Stacks", "Environmental Coalition"),
    ],
  },
]

export function listPresets(): string[] {
  return presets.map((p) => p.name)
}

export function getPreset(name: string): Preset | undefined {
  const normalized = name.toLowerCase().replace(/\s+/g, "-")
  return presets.find((p) => {
    const pn = p.name.toLowerCase().replace(/\s+/g, "-")
    return pn === normalized || pn.startsWith(normalized + "-")
  })
}

// Stub for LLM world generation — will be implemented in a follow-up task.
export function generateWorld(_description: string, _manager: unknown): never {
  throw new Error("LLM world generation not yet implemented")
}
