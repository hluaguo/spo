import { describe, it, expect } from "vitest"
import { loadPromptFragment, composePrompt } from "../../src/lib/prompt-loader"
import type { P } from "../../src/world/types"

describe("Prompt loader", () => {
  it("loadPromptFragment loads a text file", () => {
    const content = loadPromptFragment("roles/reactor.prompt")
    expect(content).toBeTruthy()
    expect(content).toContain("reactor")
  })

  it("composePrompt builds a system prompt for a P", () => {
    const p: P = {
      id: "p-1", name: "Alex", role: "reactor",
      district: "urban", group: "activists",
      personality: "You are skeptical of authority",
      perspective: "You believe regulation protects people",
      behavior: "You're quiet but opinionated",
      stance: "neutral",
      memory: ["Heard about tax policy"],
    }
    const prompt = composePrompt(p, { worldHistory: "Town debating tax reform", activeTopics: ["tax"] })
    expect(prompt).toContain("Alex")
    expect(prompt).toContain("reactor")
    expect(prompt).toContain("urban")
    expect(prompt).toContain("activists")
    expect(prompt).toContain("skeptical of authority")
  })
})
