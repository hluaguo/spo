# SPO — Simulated Public Opinion

## Overview

SPO is a CLI tool that simulates public opinion by running a world of AI agents ("Ps") with diverse personalities, perspectives, and roles. Users pipe events into a world and watch opinion evolve over rounds (weeks) through emergent discussions, debates, and stance shifts — all LLM-driven, no hard thresholds or point systems.

## Architecture

```
CLI Layer          spo <world> <event> <rounds>
                   spo init / spo list / spo status

Engine Layer       SimulationLoop (ingest → react → discuss → evolve → report)
                   MessageBus (A2A Task/Message routing in-process)
                   WorldManager (CRUD, JSON persistence)

A2A Layer          A2ARegistry (Agent Card registration + lookup)
                   A2ATypes (AgentCard, Task, Message, Part, Skill)
                   A2ADiscovery (query Ps by skill, district, tag)

Agent Layer        P agents (prompt-defined personas, A2A Agent Cards)
                   PromptLibrary (composable .prompt fragments)
                   LLMPool (shared connection, rate-limited)
                   DiscussionEngine (multi-turn A2A Task-based debates)
```

Three layers, all in-process. A2A is a middle layer — actual A2A protocol types (AgentCard, Task, Message, Part, Skill) implemented in-process with no HTTP/JSON-RPC transport.

## P Agent Model

```ts
interface P {
  id: string
  name: string
  role: string           // reactor, debater, politician, analyst,
                         // agitator, mediator, influencer, contrarian,
                         // follower, expert
  district: string
  group: string
  personality: string    // "You are skeptical of authority..."
  perspective: string    // "You believe economic growth > regulation..."
  behavior: string       // "You're talkative and enjoy debating..."
  stance: string         // current position on active topics (LLM-updated)
  memory: string[]       // last N events this P engaged with
}
```

No numeric traits, no skill points — purely prompt-defined. Each P is a JSON object, runtime overhead is just storage and LLM calls.

## Prompt Library

Composable text fragments at `prompts/`:

```
prompts/
  roles/
    reactor.prompt
    debater.prompt
    politician.prompt
    mediator.prompt
    agitator.prompt
    ...
  districts/
    urban.prompt
    rural.prompt
    suburb.prompt
    ...
  groups/
    activists.prompt
    business-owners.prompt
    students.prompt
    ...
  system/
    base.prompt           # shared preamble
    reporter.prompt       # reporter persona
    discussion.prompt     # debate framing
```

Each P's system prompt = base + role + district + group + personality/perspective strings.

## World Model

```ts
interface World {
  id: string
  name: string
  created: timestamp
  districts: District[]
  groups: Group[]
  ps: P[]
  timeline: Event[]
  activeTopics: string[]
  history: string           // LLM-generated summary (updated periodically)
}
```

World presets (built-in) define districts, groups, and population distributions. LLM-generated worlds take a user description and produce a full world structure.

## A2A — P-to-P Opinion Exchange

A2A (Agent-to-Agent) is the protocol by which Ps talk to each other to form, reinforce, or change opinions. It's the social fabric of the simulation.

### P Agent Card

Every P publishes a card describing who they are and how they engage socially:

```ts
interface PAgentCard {
  id: string
  name: string
  description: string          // personality + perspective summary
  district: string
  group: string
  role: string                 // reactor, debater, politician, mediator, etc.
  communicationStyle: string[]  // ["direct", "passive-aggressive", "persuasive", "analytical", ...]
  topics: string[]             // topics this P tends to engage with
  socialBehavior: string       // "seeks debate", "avoids conflict", "builds coalitions", ...
}
```

Cards live in the **ARegistry** — in-process lookup keyed by P id.

### P-to-P Messages

When one P wants to influence, debate, or respond to another, they send a message:

```ts
interface P2PMessage {
  id: string
  from: string          // P id
  to: string | string[] // recipient P ids, district id, or "all"
  type: "opinion" | "rebuttal" | "proposal" | "challenge" | "support" | "question"
  content: string       // what they say
  context: string       // what event or discussion this references
  timestamp: number
}
```

### Flow

1. P-A forms an opinion (from OPINE phase)
2. P-A decides to broadcast or direct-message based on personality
3. Message goes through **MessageBus** (in-process dispatch)
4. P-B receives the message as context in their next LLM call
5. P-B's LLM evaluates: "Given my personality, stance, and relationship with P-A, do I shift my opinion, rebut, ignore, or agree?"
6. If P-B responds, that's another P2PMessage — chain continues

### Discussion/Debate as Message Chains

A debate is just a chain of P2PMessages on the same topic:
```
Round 1: P-A "tax increase hurts small business"
         P-B "but it funds schools, which helps everyone"
         P-C (mediator) "maybe a phased approach?"

Round 2: P-A shifts stance slightly: "a phased approach could work..."
         P-D (politician) seizes: "I'll champion a phased plan!"
```

No hardcoded debate rules — the LLM decides whether and how each P engages based on their personality, role, and the messages they've seen.

### Discovery

The ARegistry supports queries like:
- "Find Ps in district 'urban' interested in 'economy'"
- "Find Ps with role 'mediator'"
- "Who tends to engage with P-A?"

### Why A2A

This gives us structured P-to-P communication where the protocol handles routing and discovery, but the LLM drives ALL social dynamics — who talks to whom, whether opinions shift, whether a debate emerges. The engine routes messages; the LLM decides the social outcome.

## Simulation Loop

```
INGEST → AWAKEN → OPINE → DISCUSS → EVOLVE → REPORT
```

One "round" = one week. User specifies how many rounds to run.

1. **INGEST** — User input stored as event in world timeline
2. **AWAKEN** — Two-stage triage:
   a. **Summarize** — LLM generates a short topical summary of the event
   b. **Select** — For each P (batched in groups of ~50), LLM evaluates relevance using a compressed prompt (role + personality snippet + event summary, ~200 tokens per P). Only Ps flagged as relevant proceed.
   c. Alternatively, batch-select by sampling: LLM picks a subset of Ps that represent the full spectrum of the world (ensuring diverse perspectives appear).
3. **OPINE** — Awakened Ps generate individual opinions (LLM per P, prompted with personality + memory + event)
4. **DISCUSS** — LLM examines reactions, decides if discussions/debates spark organically:
   - Opposing views → debate
   - Shared district/groups → cluster discussions
   - Politicians/influencers see opportunities to sway
5. **EVOLVE** — Ps' stances shift implicitly through discussion exposure
6. **REPORT** — Reporter P summarizes: stance changes, emerging consensus, notable events

The loop is LLM-driven at every phase — the engine doesn't hardcode rules for when debates happen or stances shift.

## LLM Provider Layer

Users configure their LLM provider globally:

```
spo provider set openai <api-key>
spo provider set anthropic <api-key>
spo provider set openai-compatible <base-url> <api-key>   # e.g. Ollama, vLLM
spo provider current    — show active provider
```

Provider config stored at `~/.spo/config.json`. Supports:
- **OpenAI** — GPT-4o, GPT-4o-mini, etc.
- **Anthropic** — Claude 3.5 Sonnet, Claude 3 Opus, etc.
- **OpenAI-compatible** — Ollama, vLLM, Groq, any OpenAI-API-compatible endpoint

If no provider configured, prompts user on first run.

## CLI Interface

```
spo provider set <type> <key|url>    — configure LLM provider
spo provider current                  — show active provider
spo init <name>                       — create world (interactive wizard)
spo init --generate <prompt>          — LLM-generate a world from description
spo <world> <event> <rounds>          — run simulation
spo <world> --interactive             — REPL mode
spo status <world>                    — show world summary
spo list                              — list all worlds
```

Worlds persist as JSON on disk at `~/.spo/worlds/`.

## Persistence

World state saved to `~/.spo/worlds/<world-id>.json`. Each simulation run loads, mutates, and saves. LLM calls are the expensive part — JSON I/O is negligible.

## Resource Strategy

- **LLM Pool** — single shared connection, sequential or batched calls
- **Selective awakening** — not every P speaks every round (LLM decides relevance)
- **In-process only** — no HTTP, no A2A protocol overhead, just message passing in memory
- **Prompt-driven** — no numeric computation, pure text generation

## Future (Deferred)

- TUI observation window (blessed or similar)

## Tech Stack

- Language: TypeScript
- LLM SDK: Vercel AI SDK (/vercel/ai) for provider-agnostic LLM calls
- CLI: minimal (Bun's built-in argv or a thin wrapper)
- Testing: Vitest
- No heavy frameworks — custom engine keeps footprint minimal

## Key Principles

- **LLM-driven** — no simulation of simulation. The LLM decides who speaks, when debates form, how stances shift.
- **Prompt-only personas** — no skill points, no thresholds, no numeric traits. Pure text personality.
- **Emergent dynamics** — debate, consensus, and polarization emerge from individual P behavior, not orchestrated rules.
- **Resource mindful** — selective awakening, shared LLM pool, minimal per-P state.
