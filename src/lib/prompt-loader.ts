import fs from "node:fs"
import path from "node:path"
import { load as yamlLoad } from "js-yaml"
import type { P } from "../world/types"

const PROMPTS_DIR = path.resolve(process.cwd(), "prompts")

export interface PromptFragment {
  metadata: Record<string, unknown>
  body: string
}

export function parseYamlFrontmatter(content: string): PromptFragment {
  const trimmed = content.trimStart()
  if (!trimmed.startsWith("---")) {
    return { metadata: {}, body: trimmed }
  }
  const endIndex = trimmed.indexOf("\n---", 3)
  if (endIndex === -1) {
    return { metadata: {}, body: trimmed }
  }
  const yamlBlock = trimmed.slice(3, endIndex).trim()
  const body = trimmed.slice(endIndex + 4).trim()
  let metadata: Record<string, unknown> = {}
  try {
    metadata = (yamlLoad(yamlBlock) as Record<string, unknown>) || {}
  } catch {
    metadata = {}
  }
  return { metadata, body }
}

export function loadPromptFragment(relativePath: string): PromptFragment {
  try {
    const fullPath = path.join(PROMPTS_DIR, relativePath)
    const content = fs.readFileSync(fullPath, "utf-8")
    return parseYamlFrontmatter(content)
  } catch {
    return { metadata: {}, body: "" }
  }
}

export interface PromptContext {
  worldHistory: string
  activeTopics: string[]
  stances?: string
}

const ROLE_FALLBACK_KEYWORDS: [string[], string][] = [
  [["analyst", "investigator", "budget", "data", "inventory", "payroll", "billing", "claims", "clerk", "inspector", "audit", "accountant", "regulatory", "compliance", "quality", "procurement", "underwriting"], "analyst"],
  [["politician", "chief", "deputy", "secretary", "strategic", "senator", "commissioner", "secretary", "commissar", "political", "party", "propaganda", "bureau", "councilor", "secretary", "committee", "officer"], "politician"],
  [["professor", "scientist", "engineer", "doctor", "fellow", "expert", "technologist", "architect", "chemist", "physicist", "logistics", "geologist", "technician", "programmer"], "expert"],
  [["organizer", "activist", "strike", "agitator", "protest", "rebel", "dissident", "whistleblower"], "agitator"],
  [["worker", "laborer", "janitor", "cleaner", "maid", "porter", "driver", "rider", "picker", "stocker", "sweeper", "collector", "delivery", "courier", "vendor", "cook", "waiter", "cashier", "salesperson", "guard", "porter"], "follower"],
  [["diplomat", "negotiator", "liaison", "mediator", "counselor", "ombudsman"], "mediator"],
  [["skeptic", "critic", "contrarian", "independent"], "contrarian"],
  [["influencer", "lobbyist", "commentator", "founder", "ceo", "director", "manager", "president", "founder", "executive", "chair", "vp", "partner", "investor", "strategist", "coordinator", "lead", "supervisor"], "influencer"],
  [["reporter", "journalist", "podcast", "editor", "filmmaker", "blogger", "anchor", "writer", "correspondent"], "reactor"],
  [["attorney", "advocate", "council", "counsel", "judge", "prosecutor", "defender"], "debater"],
]

function resolveRole(key: string): string {
  const lower = key.toLowerCase().replace(/[\s_-]/g, "")
  for (const [keywords, fallback] of ROLE_FALLBACK_KEYWORDS) {
    if (keywords.some((kw) => lower.includes(kw))) return fallback
  }
  return key
}

function promptName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-")
}

export function composePrompt(p: P, context: PromptContext): string {
  const base = loadPromptFragment("system/base.prompt")
  const roleKey = resolveRole(p.role)
  const roleFragment = loadPromptFragment(`roles/${roleKey}.prompt`)
  const districtFragment = loadPromptFragment(`districts/${promptName(p.district)}.prompt`)
  const groupFragment = loadPromptFragment(`groups/${promptName(p.group)}.prompt`)

  const allBodies = [base.body, roleFragment.body, districtFragment.body, groupFragment.body].filter(Boolean)

  return allBodies
    .join("\n\n")
    .replace(/\{\{name\}\}/g, p.name)
    .replace(/\{\{district\}\}/g, p.district)
    .replace(/\{\{group\}\}/g, p.group)
    .replace(/\{\{role\}\}/g, p.role)
    .replace(/\{\{personality\}\}/g, p.personality)
    .replace(/\{\{perspective\}\}/g, p.perspective)
    .replace(/\{\{behavior\}\}/g, p.behavior)
    .replace(/\{\{worldHistory\}\}/g, context.worldHistory)
    .replace(/\{\{activeTopics\}\}/g, context.activeTopics.join(", "))
    .replace(/\{\{stances\}\}/g, context.stances || "No current stances.")
}
