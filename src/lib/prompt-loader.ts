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

export function composePrompt(p: P, context: PromptContext): string {
  const base = loadPromptFragment("system/base.prompt")
  const roleFragment = loadPromptFragment(`roles/${p.role}.prompt`)
  const districtFragment = loadPromptFragment(`districts/${p.district}.prompt`)
  const groupFragment = loadPromptFragment(`groups/${p.group}.prompt`)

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
