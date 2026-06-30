import { describe, expect, it } from "vitest"
import { parseYamlFrontmatter, loadPromptFragment, composePrompt } from "../../src/lib/prompt-loader"
import type { P } from "../../src/world/types"

describe("parseYamlFrontmatter", () => {
  it("parses frontmatter from prompt content", () => {
    const content = `---
traits: [analytical, confrontational]
speech_style: direct
---
You are a debater.`
    const result = parseYamlFrontmatter(content)
    expect(result.metadata).toEqual({ traits: ["analytical", "confrontational"], speech_style: "direct" })
    expect(result.body).toBe("You are a debater.")
  })

  it("returns empty metadata and full body for content without frontmatter", () => {
    const content = "You are a debater."
    const result = parseYamlFrontmatter(content)
    expect(result.metadata).toEqual({})
    expect(result.body).toBe("You are a debater.")
  })

  it("handles --- in body text without splitting", () => {
    const content = `---
traits: [analytical]
---
You are a debater — pros --- and cons.`
    const result = parseYamlFrontmatter(content)
    expect(result.metadata).toEqual({ traits: ["analytical"] })
    expect(result.body).toBe("You are a debater — pros --- and cons.")
  })
})

describe("loadPromptFragment", () => {
  it("returns parsed fragment for existing file", () => {
    const frag = loadPromptFragment("roles/debater.prompt")
    expect(typeof frag.body).toBe("string")
    expect(typeof frag.metadata).toBe("object")
  })

  it("returns empty body for missing file", () => {
    const frag = loadPromptFragment("roles/nonexistent.prompt")
    expect(frag.body).toBe("")
    expect(frag.metadata).toEqual({})
  })
})

describe("composePrompt", () => {
  it("composes prompt from fragments with template variables", () => {
    const p: P = {
      id: "test-1", name: "Alex", role: "debater", district: "urban",
      group: "activists", personality: "You are passionate.", perspective: "You believe in change.",
      behavior: "You speak your mind.", stance: "neutral", memory: [],
    }
    const result = composePrompt(p, { worldHistory: "Nothing yet.", activeTopics: ["economy"] })
    expect(result).toContain("Alex")
    expect(result).toContain("urban")
    expect(result).toContain("activists")
    expect(result).toContain("Nothing yet.")
    expect(result).toContain("economy")
  })
})
