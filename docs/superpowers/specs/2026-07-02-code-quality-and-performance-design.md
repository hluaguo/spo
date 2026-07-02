# SPO — Code Quality & Performance Improvements

## Overview

Three focused changes to improve the SPO codebase: extract command handlers from `index.ts`, fix the commander ParseResult anti-pattern, and add LLM response caching.

## 1. Command Handler Extraction

### Problem

`src/index.ts` contains a 200-line switch statement that mixes command routing, business logic, and output formatting. Every new command requires modifying this file, and the handlers cannot be tested independently.

### Design

Each command case in the switch statement moves to its own file under `src/cli/handlers/`. Each file exports a single async function: `(options: CLIOptions, manager: WorldManager) => Promise<void>`.

### Files

| File | Change |
|---|---|
| `src/cli/handlers/init.ts` | New — `handleInit` |
| `src/cli/handlers/run.ts` | New — `handleRun` |
| `src/cli/handlers/generate.ts` | New — `handleGenerate` |
| `src/cli/handlers/list.ts` | New — `handleList` |
| `src/cli/handlers/status.ts` | New — `handleStatus` |
| `src/cli/handlers/transcript.ts` | New — `handleTranscript` |
| `src/cli/handlers/provider.ts` | New — `handleProvider` |
| `src/cli/handlers/index.ts` | New — barrel export |
| `src/index.ts` | Replace switch with `dispatch(options, manager)` |

### Interface

```ts
// Each handler follows this signature:
export async function handleXxx(options: CLIOptions, manager: WorldManager): Promise<void>
```

Consumes: `CLIOptions` from `commands.ts`, `WorldManager` from `manager.ts`.
Produces: side effects (logger output, file writes, world saves). No return value.

### Dispatch Function

```ts
async function dispatch(options: CLIOptions, manager: WorldManager): Promise<void> {
  switch (options.command) {
    case "init":       return handleInit(options, manager)
    case "list":       return handleList(options, manager)
    case "run":        return handleRun(options, manager)
    case "generate":   return handleGenerate(options, manager)
    case "status":     return handleStatus(options, manager)
    case "transcript": return handleTranscript(options, manager)
    case "provider-current":
    case "provider-set": return handleProvider(options, manager)
    default:           showHelp()
  }
}
```

The dispatch function stays in `index.ts` or moves to a shared location. The switch is now a trivial routing table.

### Handler Contents

Each handler is the existing case body extracted verbatim, wrapped in a function signature. No logic changes.

## 2. Commander Adoption — ParseResult Removal

### Problem

`src/cli/commands.ts` uses commander for parsing but throws `ParseResult` exceptions from action handlers, caught in a try/catch in `parseArgs`. This is fragile, confuses test setup, and makes debugging harder.

### Design

Replace the throw/catch pattern with a local mutable variable. Action handlers set the variable directly instead of throwing:

```ts
export function parseArgs(argv: string[]): CLIOptions {
  let result: CLIOptions = makeDefault({ command: "help" })
  const program = new Command()
  program.exitOverride()

  program.command("init <name>")
    .action((name, opts) => {
      result = makeDefault({ command: "init", args: [name], scale: opts.scale, concurrency: parentConcurrency })
    })

  // ... other commands similarly

  try {
    program.parse(argv, { from: "user" })
  } catch (e: any) {
    if (e.exitCode === 0) return makeDefault({ command: "help" })
    throw e
  }
  return result
}
```

Changes:
- Remove `ParseResult` class entirely
- Each action handler assigns to `result` instead of throwing
- `program.parse()` wrapped in minimal try/catch for help/version exit codes only
- `parseConcurrency` helper inlined or kept as local function
- Tests no longer need to catch ParseResult exceptions

### Bare Syntax Handling

The bare `spo <world> <event> <rounds>` syntax (where the first token isn't a known command) is handled before commander, as it is today. This detection stays the same.

## 3. LLM Response Caching

### Problem

During a simulation run, many Ps receive identical system prompts plus the same event text, resulting in duplicate LLM calls. Each duplicate wastes 1-5s of API latency and token cost. C. 50-70% of OPINE-phase calls are duplicates in a 50-P world.

### Design

In-memory LRU cache wrapping `callLLM`. Keyed by `${model}|${system}|${prompt}`.

```ts
interface CacheEntry { text: string; at: number }

const cache = new Map<string, CacheEntry>()
const MAX = 500
const TTL = 5 * 60 * 1000  // 5 minutes

async function callLLM(system: string, prompt: string, model?: string): Promise<string> {
  const key = `${model || ""}|${system}|${prompt}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.text

  const text = await rateLimiter.acquire(() => generateText({ ... }))

  if (cache.size >= MAX) {
    const oldest = cache.entries().next().value
    if (oldest) cache.delete(oldest[0])
  }
  cache.set(key, { text, at: Date.now() })

  return text
}
```

### Behavior

- **Scope:** In-process only. No persistence across restarts.
- **TTL:** 5 minutes — matches the lifetime of a typical simulation run.
- **Capacity:** 500 entries, ~200KB memory for typical response sizes.
- **Cache key includes model** — different models get different caches.
- **No opt-out flag** — transparent to the user. Negligible overhead (`Map.get` + `Map.set`).
- **`callLLMStructured` inherits** through `callLLM` automatically.

### Impact

- OPINE phase: Ps with same role + district + group share prompts → cache hits
- DISCUSS phase: broadcast messages evaluated by multiple Ps → cache hits on identical evaluations
- EVOLVE phase: stance updates on same set of messages → cache hits
- Expected: 40-60% reduction in LLM calls during a typical simulation round

## Implementation Order

1. **LLM response caching** (`src/lib/llm.ts`) — standalone change, no dependencies
2. **Command handler extraction** (new files + `src/index.ts`) — mechanical, testable
3. **Commander ParseResult removal** (`src/cli/commands.ts`) — depends on handler extraction for clean boundaries

## Files Changed

| File | Change |
|---|---|
| `src/lib/llm.ts` | Add in-memory LRU cache |
| `src/cli/handlers/init.ts` | NEW |
| `src/cli/handlers/run.ts` | NEW |
| `src/cli/handlers/generate.ts` | NEW |
| `src/cli/handlers/list.ts` | NEW |
| `src/cli/handlers/status.ts` | NEW |
| `src/cli/handlers/transcript.ts` | NEW |
| `src/cli/handlers/provider.ts` | NEW |
| `src/cli/handlers/index.ts` | NEW (barrel) |
| `src/index.ts` | Replace switch with dispatch |
| `src/cli/commands.ts` | Remove ParseResult, use local variable |

## Testing

- Existing tests should continue to pass without modification
- LLM caching tested by calling `callLLM` twice with same args → verify second call doesn't reach `generateText`
- Handler extraction enables unit testing of individual handlers (future work, not in scope)

## Constraints

- TypeScript strict mode, ESM
- All output through consola logger, never `console.log`
- No comments in code unless logic genuinely requires explanation
