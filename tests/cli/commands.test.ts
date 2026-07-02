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

  it("parses --tui without world", () => {
    const result = parseArgs(["--tui"])
    expect(result.command).toBe("run")
    expect(result.tui).toBe(true)
  })

  it("parses run with --out flag", () => {
    const result = parseArgs(["myworld", "event text", "3", "--out", "out.md"])
    expect(result.command).toBe("run")
    expect(result.world).toBe("myworld")
    expect(result.event).toBe("event text")
    expect(result.rounds).toBe(3)
    expect(result.outPath).toBe("out.md")
  })

  it("parses --concurrency as global flag", () => {
    const result = parseArgs(["list", "--concurrency", "10"])
    expect(result.command).toBe("list")
    expect(result.concurrency).toBe(10)
  })

  it("parses init with --scale", () => {
    const result = parseArgs(["init", "My Town", "--scale", "large"])
    expect(result.command).toBe("init")
    expect(result.args[0]).toBe("My Town")
    expect(result.scale).toBe("large")
  })
})
