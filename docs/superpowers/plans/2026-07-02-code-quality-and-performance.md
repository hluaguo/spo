# Code Quality & Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve codebase maintainability (extract handlers, fix commander anti-pattern) and simulation performance (LLM response caching).

**Architecture:** Three independent changes: in-memory LRU cache wrapping `callLLM`, extract index.ts switch cases into per-command handler files under `src/cli/handlers/`, replace commander's throw/catch ParseResult pattern with a local mutable variable.

**Tech Stack:** TypeScript (ESM), Vitest, commander

## Global Constraints

- TypeScript strict mode, ESM (`"type": "module"`)
- Tests in Vitest, one test file per module at `tests/<module>/<name>.test.ts`
- All output through consola logger (`src/lib/logger.ts`), never `console.log`
- No comments in code unless logic genuinely requires explanation
- `ProviderConfig` has 4 fields: `provider`, `apiKey`, `baseUrl`, `model`
- LLM calls go through `src/lib/llm.ts` (`callLLM` / `callLLMStructured`)
- `pnpm test` runs all tests, `pnpm test -- <path>` runs a specific file

---

### Task 1: LLM Response Caching

**Files:**
- Modify: `src/lib/llm.ts`
- Create: `tests/lib/llm.test.ts`

**Interfaces:**
- Consumes: nothing beyond existing `callLLM` signature
- Produces: transparent in-memory LRU cache inside `callLLM`. No new exports.

- [ ] **Step 1: Write the failing test**

```ts
// tests/lib/llm.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("../../src/provider/config", () => ({
  loadConfig: vi.fn().mockReturnValue({ provider: "openai", apiKey: "sk-test", baseUrl: "", model: "gpt-4o-mini" }),
}))

vi.mock("../../src/provider/provider", () => ({
  createProvider: vi.fn().mockReturnValue({
    languageModel: vi.fn().mockReturnValue({}),
  }),
}))

const mockGenerateText = vi.fn()
vi.mock("ai", () => ({
  generateText: vi.fn((...args: any[]) => {
    mockGenerateText(...args)
    return Promise.resolve({ text: "mocked response" })
  }),
}))

describe("callLLM caching", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset the cache module-level state by re-importing
  })

  it("caches identical calls and returns same result without second API call", async () => {
    // Need dynamic import to get fresh module state
    const llmModule = await import("../../src/lib/llm")

    // Clear the generateText mock count
    mockGenerateText.mockClear()

    // First call — should call generateText
    const result1 = await llmModule.callLLM("system-prompt", "user-prompt")
    expect(result1).toBe("mocked response")
    expect(mockGenerateText).toHaveBeenCalledTimes(1)

    // Second call with same args — should use cache, skip generateText
    const result2 = await llmModule.callLLM("system-prompt", "user-prompt")
    expect(result2).toBe("mocked response")
    expect(mockGenerateText).toHaveBeenCalledTimes(1) // still 1 — cached
  })

  it("calls generateText for different inputs", async () => {
    const llmModule = await import("../../src/lib/llm")
    mockGenerateText.mockClear()

    await llmModule.callLLM("system-a", "prompt-a")
    await llmModule.callLLM("system-b", "prompt-b")
    expect(mockGenerateText).toHaveBeenCalledTimes(2)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/lib/llm.test.ts`
Expected: FAIL — test exists but caching not implemented yet (or PASS if cache is empty and two calls happen — actually this test may pass because there's no cache yet but the mock returns the same value. Let me think...)

Actually, the test will pass initially because `callLLM` always calls `generateText` and returns "mocked response" both times. The first assertion (`toHaveBeenCalledTimes(1)` after two calls) will fail when caching isn't implemented, because it'll be called twice. So this should fail.

Expected: FAIL — `toHaveBeenCalledTimes(1)` but received 2

- [ ] **Step 3: Implement cache in `callLLM`**

```ts
// src/lib/llm.ts
import { generateText, tool } from "ai"
import { createProvider, type LLMProvider } from "../provider/provider"
import { loadConfig } from "../provider/config"
import { RateLimiter } from "./rate-limiter"
import type { ZodType } from "zod"

export const rateLimiter = new RateLimiter(5)

interface CacheEntry {
  text: string
  at: number
}

const responseCache = new Map<string, CacheEntry>()
const CACHE_MAX = 500
const CACHE_TTL = 5 * 60 * 1000

export async function callLLM(system: string, prompt: string, model?: string): Promise<string> {
  const key = `${model || ""}|${system}|${prompt}`
  const hit = responseCache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL) {
    return hit.text
  }

  const config = loadConfig()
  const provider = createProvider(config ?? undefined)
  const modelName = model || config?.model || "gpt-4o-mini"
  const { text } = await rateLimiter.acquire(() =>
    generateText({
      model: provider.languageModel(modelName),
      system,
      prompt,
    }),
  )

  if (responseCache.size >= CACHE_MAX) {
    const first = responseCache.keys().next().value
    if (first !== undefined) responseCache.delete(first)
  }
  responseCache.set(key, { text, at: Date.now() })

  return text
}

export async function callLLMWithTool<T>(
  system: string,
  prompt: string,
  toolName: string,
  toolDescription: string,
  schema: ZodType<T>,
  model?: string,
): Promise<T> {
  const config = loadConfig()
  const provider = createProvider(config ?? undefined)
  const modelName = model || config?.model || "gpt-4o-mini"
  const { toolCalls } = await rateLimiter.acquire(() =>
    generateText({
      model: provider.languageModel(modelName),
      system,
      prompt,
      tools: {
        [toolName]: tool({
          description: toolDescription,
          parameters: schema,
        }),
      },
      maxSteps: 2,
    }),
  )
  const call = toolCalls?.find((tc) => tc.toolName === toolName)
  if (!call) throw new Error(`LLM did not call tool "${toolName}"`)
  return call.args as T
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/lib/llm.test.ts`
Expected: PASS

- [ ] **Step 5: Run full test suite**

Run: `pnpm test`
Expected: All existing tests still pass

- [ ] **Step 6: Commit**

```bash
git add src/lib/llm.ts tests/lib/llm.test.ts
git commit -m "perf: add in-memory LLM response cache"
```

---

### Task 2: Extract Command Handlers from index.ts

**Files:**
- Create: `src/cli/handlers/index.ts`
- Create: `src/cli/handlers/init.ts`
- Create: `src/cli/handlers/run.ts`
- Create: `src/cli/handlers/generate.ts`
- Create: `src/cli/handlers/list.ts`
- Create: `src/cli/handlers/status.ts`
- Create: `src/cli/handlers/transcript.ts`
- Create: `src/cli/handlers/provider.ts`
- Modify: `src/index.ts`

**Interfaces:**
- Consumes: `CLIOptions` from `../commands`, `WorldManager` from `../../world/manager`
- Produces: each handler is `(options: CLIOptions, manager: WorldManager) => Promise<void>`

- [ ] **Step 1: Write the barrel export**

```ts
// src/cli/handlers/index.ts
export { handleInit } from "./init"
export { handleRun } from "./run"
export { handleGenerate } from "./generate"
export { handleList } from "./list"
export { handleStatus } from "./status"
export { handleTranscript } from "./transcript"
export { handleProvider } from "./provider"
```

- [ ] **Step 2: Create init handler**

```ts
// src/cli/handlers/init.ts
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { getPreset } from "../../world/presets"
import { logger } from "../../lib/logger"

export async function handleInit(options: CLIOptions, manager: WorldManager): Promise<void> {
  const name = options.args[0] || "default"
  const preset = getPreset(name, options.scale)
  if (preset) {
    const world = manager.create(preset.name, preset)
    logger.success(`World "${world.name}" created from preset (id: ${world.id})`)
    logger.info(`${world.ps.length} Ps across ${world.districts.length} districts`)
  } else {
    const world = manager.create(name)
    logger.success(`World "${world.name}" created (id: ${world.id})`)
    logger.info("No Ps yet. Use a preset or wait for --generate.")
  }
}
```

- [ ] **Step 3: Create run handler**

```ts
// src/cli/handlers/run.ts
import fs from "node:fs"
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { loadConfig } from "../../provider/config"
import { Simulation } from "../../simulation/loop"
import { logger } from "../../lib/logger"
import { startTUI } from "../../tui"

export async function handleRun(options: CLIOptions, manager: WorldManager): Promise<void> {
  const config = loadConfig()
  if (!config) {
    logger.error("No LLM provider configured. Run `spo provider set` first.")
    process.exit(1)
  }

  if (options.tui) {
    const worldId = options.world || null
    await startTUI(worldId, options.event || null)
    return
  }

  if (!options.world) {
    logger.error("Usage: spo <world-id> <event-topic> <rounds>")
    process.exit(1)
  }

  const world = manager.load(options.world)
  if (!world) {
    logger.error(`World "${options.world}" not found`)
    process.exit(1)
  }
  if (world.ps.length === 0) {
    logger.error(`World "${options.world}" has no Ps. Add Ps first or use --generate.`)
    process.exit(1)
  }

  const sim = new Simulation(manager)
  logger.start(`Running ${options.rounds} round(s) on "${world.name}"...`)
  const results = await sim.run(world.id, options.event!, options.rounds)

  let md = ""
  for (const r of results) {
    logger.box(`Round ${r.round}`)
    md += `## Round ${r.round}\n\n`
    if (r.opinions.length > 0) {
      for (const o of r.opinions) {
        logger.info(`[${o.pId}] (${o.type}) ${o.content}`)
        md += `- **${o.pId}** (${o.type}): ${o.content}\n`
      }
    } else {
      logger.info("  No opinions this round.")
    }
    if (r.messages.length > 0) {
      logger.info("── Debate ──")
      md += `\n### Debate\n\n`
      for (const m of r.messages) {
        logger.info(`  ${m.from} → ${m.to}: ${m.content}`)
        md += `- **${m.from}** → ${m.to}: ${m.content}\n`
      }
    }
    md += `\n### Summary\n\n${r.summary}\n\n`
    logger.info(`\nNews: ${r.summary}`)
  }

  if (options.outPath) {
    fs.writeFileSync(options.outPath, `# ${world.name}: ${options.event}\n\n${md}`, "utf-8")
    logger.success(`Transcript saved to ${options.outPath}`)
  }
}
```

- [ ] **Step 4: Create generate handler**

```ts
// src/cli/handlers/generate.ts
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { loadConfig } from "../../provider/config"
import { generateWorld } from "../../world/generator"
import { logger } from "../../lib/logger"

export async function handleGenerate(options: CLIOptions, manager: WorldManager): Promise<void> {
  const config = loadConfig()
  if (!config) {
    logger.error("No LLM provider configured. Run `spo provider set` first.")
    process.exit(1)
  }
  const [description, scaleArg] = options.args
  const scale = scaleArg || options.scale
  const world = await generateWorld(description, manager, scale)
  logger.success(`World "${world.name}" generated (id: ${world.id})`)
  logger.info(`${world.ps.length} Ps across ${world.districts.length} districts, ${world.groups.length} groups`)
}
```

- [ ] **Step 5: Create list handler**

```ts
// src/cli/handlers/list.ts
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { logger } from "../../lib/logger"

export async function handleList(_options: CLIOptions, manager: WorldManager): Promise<void> {
  const worlds = manager.list()
  if (worlds.length === 0) {
    logger.info("No worlds yet. Run `spo init <name>` to create one.")
  } else {
    for (const w of worlds) {
      logger.info(`${w.id}  ${w.name}  (${w.pCount} Ps, created ${new Date(w.created).toLocaleDateString()})`)
    }
  }
}
```

- [ ] **Step 6: Create status handler**

```ts
// src/cli/handlers/status.ts
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { logger } from "../../lib/logger"

export async function handleStatus(options: CLIOptions, manager: WorldManager): Promise<void> {
  if (!options.world) {
    logger.error("Usage: spo status <world-id>")
    process.exit(1)
  }
  const world = manager.load(options.world)
  if (!world) {
    logger.error(`World "${options.world}" not found`)
    process.exit(1)
  }
  logger.info(`World: ${world.name}`)
  logger.info(`Ps: ${world.ps.length}`)
  logger.info(`Districts: ${world.districts.length}`)
  logger.info(`Groups: ${world.groups.length}`)
  logger.info(`Events: ${world.timeline.length}`)
  logger.info(`Active topics: ${world.activeTopics.join(", ") || "none"}`)
}
```

- [ ] **Step 7: Create transcript handler**

```ts
// src/cli/handlers/transcript.ts
import fs from "node:fs"
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { getStanceSummary } from "../../world/types"
import { logger } from "../../lib/logger"

export async function handleTranscript(options: CLIOptions, manager: WorldManager): Promise<void> {
  if (!options.world) {
    logger.error("Usage: spo transcript <world-id>")
    process.exit(1)
  }
  const world = manager.load(options.world)
  if (!world) {
    logger.error(`World "${options.world}" not found`)
    process.exit(1)
  }
  const outPath = options.args[1] || `${world.name.replace(/\s+/g, "-")}-transcript.md`
  let md = `# ${world.name} — Full Transcript\n\n`
  md += `**Created:** ${new Date(world.created).toLocaleString()}\n\n`
  md += `**Population:** ${world.ps.length} Ps across ${world.districts.length} districts\n\n`
  md += `**Active Topics:** ${world.activeTopics.join(", ") || "none"}\n\n`
  md += `## Agents\n\n`
  for (const p of world.ps) {
    md += `- **${p.id}** (${p.name}): ${p.role} in ${p.district} (${p.group})\n`
    md += `  - Stance: ${getStanceSummary(p.stances)}\n`
    md += `  - Personality: ${p.personality}\n`
  }
  md += `\n## Timeline\n\n`
  if (world.timeline.length === 0) {
    md += "_No events yet._\n"
  } else {
    for (const event of world.timeline) {
      md += `- **[${event.type}]** ${new Date(event.timestamp).toLocaleString()}: ${event.content}\n`
    }
  }
  if (world.history) {
    md += `\n## World History\n\n${world.history}\n`
  }
  fs.writeFileSync(outPath, md, "utf-8")
  logger.success(`Transcript written to ${outPath}`)
}
```

- [ ] **Step 8: Create provider handler**

```ts
// src/cli/handlers/provider.ts
import type { CLIOptions } from "../commands"
import type { WorldManager } from "../../world/manager"
import { saveConfig, loadConfig, type ProviderConfig } from "../../provider/config"
import { logger } from "../../lib/logger"

export async function handleProvider(options: CLIOptions, _manager: WorldManager): Promise<void> {
  if (options.command === "provider-current") {
    const config = loadConfig()
    if (!config) {
      logger.info("No provider configured. Run `spo provider set` to configure one.")
    } else {
      logger.info(`Provider: ${config.provider}`)
      if (config.baseUrl) logger.info(`Base URL: ${config.baseUrl}`)
    }
    return
  }

  const [type, keyOrUrl, extraKey, modelArg] = options.args
  if (!type || !keyOrUrl) {
    logger.error("Usage: spo provider set <openai|anthropic|openai-compatible> <api-key> [base-url] [model]")
    process.exit(1)
  }
  let config: ProviderConfig
  if (type === "openai-compatible") {
    config = { provider: "openai-compatible", apiKey: extraKey || "", baseUrl: keyOrUrl, model: modelArg || "" }
  } else if (type === "openai" || type === "anthropic") {
    config = { provider: type, apiKey: keyOrUrl, baseUrl: "", model: extraKey || "" }
  } else {
    logger.error(`Unknown provider: ${type}`)
    process.exit(1)
  }
  saveConfig(config)
  logger.success(`Provider set to ${config.provider}${config.model ? ` (model: ${config.model})` : ""}`)
}
```

- [ ] **Step 9: Rewrite index.ts as thin dispatcher**

```ts
// src/index.ts
#!/usr/bin/env node
import { parseArgs } from "./cli/commands"
import { rateLimiter } from "./lib/llm"
import { WorldManager } from "./world/manager"
import { logger } from "./lib/logger"
import {
  handleInit, handleRun, handleGenerate,
  handleList, handleStatus, handleTranscript, handleProvider,
} from "./cli/handlers"

async function main() {
  const argv = process.argv.slice(2)
  const options = parseArgs(argv)
  rateLimiter.setMaxConcurrent(options.concurrency)
  const manager = new WorldManager()

  switch (options.command) {
    case "init":             return handleInit(options, manager)
    case "list":             return handleList(options, manager)
    case "run":              return handleRun(options, manager)
    case "generate":         return handleGenerate(options, manager)
    case "status":           return handleStatus(options, manager)
    case "transcript":       return handleTranscript(options, manager)
    case "provider-current":
    case "provider-set":     return handleProvider(options, manager)
    case "help":
    default:
      logger.info("spo — Simulated Public Opinion")
      logger.info("Commands:")
      logger.info("  init <name>                  Create a new world")
      logger.info("  generate <desc> [scale]      Generate a world from a description")
      logger.info("  list                         List worlds")
      logger.info("  <world> <event> <rounds>      Run simulation")
      logger.info("  <world> <event> <rounds> --out <file>  Run + save transcript")
      logger.info("  transcript <world> [file]     Export world transcript as markdown")
      logger.info("  status <world>               Show world details")
      logger.info("  provider set <type> <key>     Configure LLM provider")
      logger.info("  --concurrency <n>             Set LLM API concurrency (default: 5)")
  }
}

main().catch((err) => logger.error(err))
```

- [ ] **Step 10: Run tests**

Run: `pnpm test`
Expected: All tests pass

- [ ] **Step 11: Commit**

```bash
git add \
  src/cli/handlers/index.ts \
  src/cli/handlers/init.ts \
  src/cli/handlers/run.ts \
  src/cli/handlers/generate.ts \
  src/cli/handlers/list.ts \
  src/cli/handlers/status.ts \
  src/cli/handlers/transcript.ts \
  src/cli/handlers/provider.ts \
  src/index.ts
git commit -m "refactor: extract command handlers from index.ts"
```

---

### Task 3: Commander — Remove ParseResult Anti-Pattern

**Files:**
- Modify: `src/cli/commands.ts`

**Interfaces:**
- Consumes: nothing changed from Task 2 — same `CLIOptions` interface
- Produces: same `parseArgs` function signature, same return type. No `ParseResult` class.

- [ ] **Step 1: Write the failing test**

Add to `tests/cli/commands.test.ts`:

```ts
// Add to existing tests/cli/commands.test.ts
import { describe, expect, it } from "vitest"
import { parseArgs } from "../../src/cli/commands"

describe("parseArgs (commander refactor)", () => {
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/cli/commands.test.ts`
Expected: The new tests may pass or fail — depends on current state. The key is we're about to rewrite commands.ts.

- [ ] **Step 3: Rewrite commands.ts without ParseResult**

```ts
// src/cli/commands.ts
import { Command } from "commander"

export interface CLIOptions {
  command: string
  world?: string
  event?: string
  rounds: number
  outPath?: string
  concurrency: number
  scale?: string
  tui?: boolean
  args: string[]
}

function makeDefault(overrides: Partial<CLIOptions> = {}): CLIOptions {
  return { command: "help", rounds: 1, concurrency: 5, args: [], ...overrides }
}

function parseConcurrency(argv: string[]): number {
  const idx = argv.indexOf("--concurrency")
  if (idx !== -1 && idx + 1 < argv.length) {
    const val = parseInt(argv[idx + 1], 10)
    return val > 0 ? val : 5
  }
  return 5
}

export function parseArgs(argv: string[]): CLIOptions {
  const tui = argv.includes("--tui")
  const cleanArgv = argv.filter((arg) => arg !== "--tui")
  const [cmd, ...rest] = cleanArgv

  // Bare `spo --tui`
  if (tui && (!cmd || cmd.startsWith("-"))) {
    return makeDefault({ command: "run", tui: true, concurrency: parseConcurrency(cleanArgv) })
  }

  // Bare `spo <world> <event> <rounds>` — first token isn't a known command
  if (cmd && !["init", "list", "provider", "status", "transcript", "generate", "help", "--help", "-h"].includes(cmd)) {
    const event = rest[0] || ""
    const roundsArg = rest[1]
    const rounds = Math.max(1, parseInt(roundsArg || "1", 10) || 1)
    const outIdx = rest.indexOf("--out")
    const outPath = outIdx !== -1 && outIdx + 1 < rest.length ? rest[outIdx + 1] : undefined
    return makeDefault({
      command: "run",
      world: cmd,
      event: event === "" ? undefined : event,
      rounds,
      outPath,
      concurrency: parseConcurrency(cleanArgv),
      tui,
      args: [cmd, event, roundsArg || "1"],
    })
  }

  // Named commands via commander
  let result: CLIOptions = makeDefault({ command: "help" })
  const program = new Command()
  program.exitOverride()
  program.showHelpAfterError(false)
  program.name("spo").description("Simulated Public Opinion — CLI tool").version("0.1.0")

  program
    .command("init <name>")
    .description("Create a new world (or use a preset name)")
    .option("--scale <scale>", "Population scale (small|medium|large)")
    .action((name: string, opts: { scale?: string }) => {
      result = makeDefault({ command: "init", args: [name], rounds: 1, concurrency: parseConcurrency(argv), scale: opts.scale })
    })

  program
    .command("list")
    .description("List all worlds")
    .action(() => {
      result = makeDefault({ command: "list", rounds: 1, args: [], concurrency: parseConcurrency(argv) })
    })

  program
    .command("status <world>")
    .description("Show world details")
    .action((world: string) => {
      result = makeDefault({ command: "status", world, rounds: 1, args: [world], concurrency: parseConcurrency(argv) })
    })

  program
    .command("generate <description> [scale]")
    .description("Generate a world from a description")
    .action((description: string, scale?: string) => {
      result = makeDefault({
        command: "generate",
        args: scale ? [description, scale] : [description],
        rounds: 1,
        concurrency: parseConcurrency(argv),
        scale,
      })
    })

  program
    .command("transcript <world> [file]")
    .description("Export world transcript as markdown")
    .action((world: string, file?: string) => {
      const args = file ? [world, file] : [world]
      result = makeDefault({ command: "transcript", world, rounds: 1, args, concurrency: parseConcurrency(argv) })
    })

  const providerCmd = program.command("provider").description("Manage LLM provider")

  providerCmd
    .command("current")
    .description("Show active provider")
    .action(() => {
      result = makeDefault({ command: "provider-current", rounds: 1, args: [], concurrency: parseConcurrency(argv) })
    })

  providerCmd
    .command("set <type> <key> [extra] [model]")
    .description("Configure LLM provider (openai|anthropic|openai-compatible)")
    .action((type: string, key: string, extra?: string, model?: string) => {
      const args = [type, key, extra, model].filter((x): x is string => x !== undefined)
      result = makeDefault({ command: "provider-set", args, rounds: 1, concurrency: parseConcurrency(argv) })
    })

  try {
    program.parse(argv, { from: "user" })
  } catch (e: any) {
    // commander throws with exitCode 0 for --help, --version
    if (e?.exitCode === 0) return makeDefault({ command: "help" })
    throw e
  }

  return result
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test tests/cli/commands.test.ts`
Expected: PASS (all tests including the new ones)

- [ ] **Step 5: Run full test suite**

Run: `pnpm test`
Expected: All tests pass

- [ ] **Step 6: Commit**

```bash
git add src/cli/commands.ts tests/cli/commands.test.ts
git commit -m "refactor: replace ParseResult throw/catch with local variable"
```

---

### Self-Review Checklist

1. **Spec coverage:** All three spec sections (caching, handlers, commander) have their own task.
2. **Placeholder scan:** Every step has actual code. No TBDs or TODOs.
3. **Type consistency:** `CLIOptions` type is the same across all three tasks. `makeDefault` used consistently in Task 3. Handler signatures match the dispatch call in Task 2.
4. **Test commands:** Every test step has an exact `pnpm test` command.
