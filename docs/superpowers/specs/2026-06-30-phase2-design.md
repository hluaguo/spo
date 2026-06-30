# SPO Phase 2 — Prompt Content, World Gen, Stances, Relationships, Scaling & Rate Limiting

## Overview

Phase 2 adds 6 features on top of the existing simulation loop: richer prompt fragments with metadata, LLM-powered world generation, per-topic stance tracking, a relationship system, configurable scale presets, and API concurrency control. Interactive mode (REPL/TUI) is deferred.

## 1. API Rate Limiter

### Design

A simple semaphore-based concurrency limiter wraps all LLM calls:

```ts
// src/lib/rate-limiter.ts
class RateLimiter {
  constructor(private maxConcurrent: number = 5) {}
  async acquire<T>(fn: () => Promise<T>): Promise<T> { /* release when done */ }
}
```

### Integration

- `callLLM` in `src/lib/llm.ts` acquires a permit before calling `generateText`
- `callLLMStructured` inherits the limit through `callLLM`
- Default concurrency: 5
- Configurable via `--concurrency N` flag on the CLI

### Files

| File | Change |
|---|---|
| `src/lib/rate-limiter.ts` | New — RateLimiter class |
| `src/lib/llm.ts` | Wrap `generateText` call with RateLimiter |
| `src/cli/commands.ts` | Add `--concurrency` global flag |
| `src/index.ts` | Pass concurrency to `callLLM` or construct limiter |

## 2. Richer Prompt Fragments

### Design

Each `.prompt` file in `prompts/` gets two parts:

1. **YAML frontmatter** — machine-readable metadata for A2A routing, post-analysis, and agent cards
2. **Expanded narrative body** — 3-5 sentences with specific beliefs, speech patterns, triggers, and tactics

### YAML Schema

```yaml
---
# Roles
traits: string[]
speech_style: string
triggers: string[]
debate_tactics: string[]

# Districts
values: string[]
concerns: string[]
demographics: string

# Groups
mission: string
composition: string
tactics: string[]

# System
purpose: string
format_instructions: string
output_structure: string
---
```

### Prompt Body Expansion

Each fragment grows from 1 sentence → 3-5 sentences with:
- Concrete beliefs ("You believe property taxes are already too high")
- Speech patterns ("You use folksy analogies and avoid technical jargon")
- Engagement triggers ("Medical misinformation makes you immediately speak up")
- Role-specific depth ("As a mediator, you seek compromise before confrontation")

### Integration

- `loadPromptFragment` parses frontmatter (if present) and returns both parts
- Files without frontmatter (e.g., user-created) return empty metadata + full body — backward compatible
- `composePrompt` uses the body text for LLM system prompts
- Frontmatter feeds into `PAgentCard` construction in the simulation loop
- All 25 existing `.prompt` files rewritten

### Files

| File | Change |
|---|---|
| `prompts/roles/*.prompt` | All 9 → YAML + expanded body |
| `prompts/districts/*.prompt` | All 7 → YAML + expanded body |
| `prompts/groups/*.prompt` | All 8 → YAML + expanded body |
| `prompts/system/base.prompt` | Expanded with YAML frontmatter |
| `src/lib/prompt-loader.ts` | Parse YAML frontmatter, expose `PromptFragment` type |

### PromptFragment Type

```ts
interface PromptFragment {
  metadata: Record<string, unknown>  // parsed YAML
  body: string                        // narrative content
}
```

## 3. LLM World Generation (Staged)

### Design

Two-stage LLM pipeline:

**Stage 1 — Generate World Structure:**
```
Input:  "a futuristic city state"
Prompt: system/world-builder.prompt
Output: { name, description, history, districts[{name, description}], groups[{name, description}] }
```

**Stage 2 — Generate Ps per District×Group:**
```
For each (district, group) combo:
  Prompt: system/p-builder.prompt
  Context: world description, district description, group description, scale level
  Output: P[] (with roles, personalities, perspectives, behaviors)
```

### Scale Integration

```
small  → 1 P per (district × group) = 9 Ps (3×3)
medium → 3 P per combo             = 27 Ps (default)
large  → 5 P per combo             = 45 Ps
```

### Files

| File | Change |
|---|---|
| `src/world/generator.ts` | Full staged implementation |
| `prompts/system/world-builder.prompt` | New |
| `prompts/system/p-builder.prompt` | New |
| `src/cli/commands.ts` | `init --generate <desc> --scale <level>` |
| `src/index.ts` | Wire to generator |

## 4. Per-Topic Stance Tracking

### Design

Replace single `stance: string` with a structured array:

```ts
interface Stance {
  topic: string
  position: string    // e.g. "Strongly supports affordable housing"
  confidence: number  // 0.0 (weak) to 1.0 (strongly held)
}
```

On `P`:
```ts
// Before:
stance: string
// After:
stances: Stance[]
```

### Behavior

- `World.activeTopics` defines which topics are tracked
- When a new topic is added to `activeTopics`, each P gets an initial stance by asking the LLM: "Given your personality and perspective, what's your initial position on [topic]?" (runs during AWAKEN phase for the affected topic)
- OPINE phase: LLM generates an opinion relevant to the P's relevant topic, considering their current stance on it
- EVOLVE phase: LLM updates stance per topic based on messages received (position text + confidence)
- If no active topics exist, Ps get an empty stances array (initialized on first event)
- Reporter summarizes stance shifts per topic

### Backward Compatibility

- Existing saved worlds have `P.stance: string` (single string). On load, migration runs:
  - If `stance` exists and `stances` doesn't, set `stances = [{ topic: "general", position: stance, confidence: 0.5 }]`
  - Remove `stance` field after migration
  - This happens in `WorldManager.load()`

### Impact on Simulation Loop

| Phase | Change |
|---|---|
| INGEST | User event adds/updates topics in `activeTopics` |
| AWAKEN | Filter Ps by topic relevance using current stances |
| OPINE | Pass relevant stances to LLM; output includes topic context |
| EVOLVE | Update per-topic position + confidence; emit relationship signals |
| REPORT | Summarize stance shifts per topic across all Ps |

### Files

| File | Change |
|---|---|
| `src/world/types.ts` | Add `Stance` interface, change `P.stance` → `P.stances` |
| `src/simulation/opine.ts` | Accept stances, include in LLM context |
| `src/simulation/evolve.ts` | Update per-topic stances |
| `src/simulation/loop.ts` | Initialize and pass stances through phases |
| `src/world/presets.ts` | Update P creation: `stances: []` |
| All prompt files | Add `{{stances}}` variable reference |

## 5. Relationship System

### Design

Central `RelationshipGraph` class + per-P text summary:

```ts
interface RelationshipEntry {
  affinity: -1 | 0 | 1   // -1 hostile, 0 neutral, 1 ally
  history: string[]       // "supported P's position on tax reform"
}

class RelationshipGraph {
  private edges: Map<string, Map<string, RelationshipEntry>>

  setAffinity(from: string, to: string, affinity: -1 | 0 | 1, reason: string): void
  getAffinity(from: string, to: string): number
  getHistory(from: string, to: string): string[]
  findAllies(p: string): string[]
  findRivals(p: string): string[]
  summarize(p: string): string  // "You trust Jordan (+1), distrust Riley (-1)"
}
```

### On P (for LLM context)

```ts
// Added to P:
relationshipSummary: string  // refreshed each round by RelationshipGraph.summarize()
```

### Affinity Updates

- EVOLVE phase: after stance update, compare P's stances with other Ps' stances on same topics
  - Agreement on a topic → +1 affinity
  - Disagreement → -1 affinity
  - Cause stored in history (e.g., "agreed on housing reform")
- Relationship summary regenerated and stored on P for LLM context next round

### Message Routing Impact

- DISCUSS phase uses `findAllies`/`findRivals` to influence who talks to whom:
  - Allies are more likely to receive supportive messages
  - Rivals are more likely to receive challenges/rebuttals

### Persistence

- `RelationshipGraph` is serialized as a simple edge list on `World`:
  ```ts
  // On World:
  relationshipEdges: { from: string; to: string; affinity: -1|0|1; history: string[] }[]
  ```
- Loaded from world on simulation start, updated during EVOLVE, saved with world

### Files

| File | Change |
|---|---|
| `src/simulation/relationship.ts` | NEW — `RelationshipGraph` class |
| `src/world/types.ts` | Add `relationshipEdges` to `World`, `relationshipSummary` to `P` |
| `src/simulation/evolve.ts` | Update affinity based on stance comparison |
| `src/simulation/discuss.ts` | Use affinity for message routing |
| `src/simulation/loop.ts` | Create and pass `RelationshipGraph` from `World.relationshipEdges` |

## 6. Scale Presets

### Design

```ts
type ScaleLevel = "small" | "medium" | "large"

interface ScaleConfig {
  psPerGroup: number
  // Future: districtMultiplier, groupMultiplier
}

const SCALES: Record<ScaleLevel, ScaleConfig> = {
  small:  { psPerGroup: 1 },
  medium: { psPerGroup: 3 },
  large:  { psPerGroup: 5 },
}
```

### CLI

```
spo init "Small Town USA" --scale large
spo init --generate "a cyberpunk city" --scale small
```

`ScaleConfig` is internal only — not exposed as CLI flags. The enum-based CLI (`--scale small|medium|large`) is the user-facing interface.

### Integration

- Preset-based worlds: `createPs` takes `psPerGroup` to determine how many Ps per (role list) iteration
- LLM-generated worlds: Stage 2 of world gen uses `psPerGroup` to determine how many Ps per (district × group) combo

### Files

| File | Change |
|---|---|
| `src/world/presets.ts` | `createPs` accepts `count` param; presets return based on scale |
| `src/world/generator.ts` | Stage 2 uses `psPerGroup` from scale config |
| `src/cli/commands.ts` | `--scale` flag on `init` |
| `src/index.ts` | Pass scale to preset/generator |

## Implementation Order

1. **Rate limiter** — cross-cutting dependency (used everywhere)
2. **Prompt fragments** — content + YAML parsing (needed for world gen and simulation quality)
3. **Scale presets** — simple change, unblocks world gen
4. **LLM world generation** — uses prompts + scale
5. **Per-topic stances** — simulation depth
6. **Relationship system** — simulation depth (depends on stances for affinity calculation)

## Files Changed (Summary)

| File | Feature |
|---|---|
| `src/lib/rate-limiter.ts` | NEW — Rate limiter |
| `src/lib/llm.ts` | Rate limiter integration |
| `src/lib/prompt-loader.ts` | YAML frontmatter parsing |
| `src/world/types.ts` | Stances, relationshipSummary, relationshipEdges |
| `src/world/generator.ts` | Full staged LLM gen |
| `src/world/presets.ts` | Scale param |
| `src/simulation/relationship.ts` | NEW — RelationshipGraph |
| `src/simulation/opine.ts` | Per-topic context |
| `src/simulation/evolve.ts` | Stance + affinity updates |
| `src/simulation/discuss.ts` | Affinity-based routing |
| `src/simulation/loop.ts` | Wire all new systems |
| `src/simulation/reporter.ts` | Per-topic summary |
| `src/cli/commands.ts` | `--concurrency`, `--generate`, `--scale` |
| `src/index.ts` | Dispatch to new features |
| `prompts/**/*.prompt` | All 25 expanded + YAML frontmatter |
| `prompts/system/world-builder.prompt` | NEW |
| `prompts/system/p-builder.prompt` | NEW |
