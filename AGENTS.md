# SPO — Agent Instructions

## Superpowers Workflow

Whenever you start work on this project:

1. Load the **brainstorming** skill for any design decisions
2. Load the **writing-plans** skill to create implementation plans
3. Load the **subagent-driven-development** skill to execute plans
4. Use the **requesting-code-review** skill for final review
5. Use **test-driven-development** skill for implementation

## Context & Memory

- This project uses **codebase-memory-mcp** for code discovery
- Always prefer `search_graph` / `trace_path` / `get_code_snippet` over grep/glob
- Run `codebase-memory-mcp_index_repository` after any significant changes

## Architecture Summary

- **A2A layer** (`src/a2a/`): In-process P-to-P messaging — types (`PAgentCard`, `P2PMessage`), `ARegistry` (agent card lookup by role/district/topic), `MessageBus` (subscribe/send/broadcast)
- **World layer** (`src/world/`): Model types (`P`, `World`, `District`, `Group`, `Event`), `WorldManager` (CRUD with JSON persistence at `~/.spo/worlds/`), presets (`Small Town USA`, `Tech Hub City`)
- **Simulation layer** (`src/simulation/`): Loop orchestration — phases: `awaken` (select Ps), `opine` (generate opinions), `discuss` (P-to-P debate via MessageBus), `evolve` (update stances), `report` (round summary)
- **Provider layer** (`src/provider/`): Config (`~/.spo/config.json`), provider factory (OpenAI / Anthropic / OpenAI-compatible via Vercel AI SDK)
- **CLI layer** (`src/cli/`): Command parsing, main entry point (`src/index.ts`)
- **Lib** (`src/lib/`): `logger` (consola), `llm.ts` (`callLLM` / `callLLMStructured`), `prompt-loader` (composable `.prompt` files)

## Key Conventions

- TypeScript strict mode, ESM (`"type": "module"`)
- Tests in **Vitest**, one test file per module at `tests/<module>/<name>.test.ts`
- Prompts as composable `.prompt` files in `prompts/` (roles/, districts/, groups/, system/)
- All output through **consola logger** (`src/lib/logger.ts`), never `console.log`
- Provider `model` field is always included (defaults to `""` when unset)
- LLM calls go through `src/lib/llm.ts` (`callLLM` / `callLLMStructured`)
- The `ProviderConfig` interface has 4 fields: `provider`, `apiKey`, `baseUrl`, `model`
- **Do NOT add comments to code unless the logic genuinely requires explanation**

## Development Commands

| Command | Description |
|---|---|
| `pnpm dev` | Run CLI via tsx |
| `pnpm dev -- <args>` | Pass args to CLI |
| `pnpm test` | Run all tests |
| `pnpm test:watch` | Watch mode |
| `pnpm test -- <path>` | Run specific test file |
| `npx tsc --noEmit` | Type check |

## Relevant Files

### A2A layer (`src/a2a/`)
- `types.ts` — `PAgentCard`, `P2PMessage`, `P2PMessageType` types
- `registry.ts` — `ARegistry` class (register, get, findByRole/District/Topic, all)
- `bus.ts` — `MessageBus` class (subscribe, send, getMessages, getMessagesForP)

### World layer (`src/world/`)
- `types.ts` — `P`, `World`, `Event`, `District`, `Group` interfaces
- `manager.ts` — `WorldManager` (create, load, save, list, delete, addP, removeP, addEvent)
- `presets.ts` — Built-in world presets (`Small Town USA`, `Tech Hub City`)

### Simulation layer (`src/simulation/`)
- `loop.ts` — `Simulation` class (run method orchestrates all phases)
- `awaken.ts` — Select which Ps react to an event
- `opine.ts` — Generate opinions for awakened Ps
- `discuss.ts` — Fan out opinions, generate debate responses
- `evolve.ts` — Update P stances based on messages received
- `reporter.ts` — Generate round summary

### Provider layer (`src/provider/`)
- `config.ts` — `ProviderConfig` interface, `loadConfig`, `saveConfig`, `ensureSpoDir`
- `provider.ts` — `createProvider` (factory: OpenAI / Anthropic / OpenAI-compatible)

### CLI layer (`src/cli/`)
- `commands.ts` — `parseArgs`, `CLIOptions` types
- `src/index.ts` — Main entry point, command dispatch

### Lib (`src/lib/`)
- `logger.ts` — consola logger instance
- `llm.ts` — `callLLM(system, prompt, model?)`, `callLLMStructured<T>(...)`
- `prompt-loader.ts` — `loadPromptFragment`, `composePrompt(p, context)`

### Other
- `prompts/` — Composable `.prompt` files (roles/, districts/, groups/, system/)
- `docs/superpowers/specs/` — Design specification
- `docs/superpowers/plans/` — Implementation plans
- `.superpowers/sdd/progress.md` — Development progress ledger
