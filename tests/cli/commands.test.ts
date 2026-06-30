import { describe, it, expect } from "vitest"
import { parseArgs, type CLIOptions } from "../../src/cli/commands"

describe("CLI commands", () => {
  it("parses 'spo init myworld'", () => {
    const result = parseArgs(["init", "myworld"])
    expect(result.command).toBe("init")
    expect(result.args).toContain("myworld")
  })

  it("parses 'spo myworld event text 5'", () => {
    const result = parseArgs(["myworld", "event text", "5"])
    expect(result.command).toBe("run")
    expect(result.world).toBe("myworld")
    expect(result.event).toBe("event text")
    expect(result.rounds).toBe(5)
  })

  it("parses 'spo provider set openai sk-xxx'", () => {
    const result = parseArgs(["provider", "set", "openai", "sk-xxx"])
    expect(result.command).toBe("provider-set")
  })

  it("parses 'spo list'", () => {
    const result = parseArgs(["list"])
    expect(result.command).toBe("list")
  })
})
