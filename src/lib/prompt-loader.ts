import fs from "node:fs"
import path from "node:path"
import type { P } from "../world/types"

const PROMPTS_DIR = path.resolve(process.cwd(), "prompts")

export function loadPromptFragment(relativePath: string): string {
  const fullPath = path.join(PROMPTS_DIR, relativePath)
  return fs.readFileSync(fullPath, "utf-8").trim()
}

export interface PromptContext {
  worldHistory: string
  activeTopics: string[]
}

export function composePrompt(p: P, context: PromptContext): string {
  const base = loadPromptFragment("system/base.prompt")
  const roleFragment = loadPromptFragment(`roles/${p.role}.prompt`)
  const districtFragment = loadPromptFragment(`districts/${p.district}.prompt`)
  const groupFragment = loadPromptFragment(`groups/${p.group}.prompt`)

  const allFragments = [base, roleFragment, districtFragment, groupFragment].filter(Boolean)

  return allFragments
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
}
