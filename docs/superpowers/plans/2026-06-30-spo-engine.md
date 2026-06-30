# SPO Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the core SPO simulation engine — a CLI tool that simulates public opinion via LLM-driven P agents with A2A-style communication.

**Architecture:** In-process TypeScript engine with three layers: A2A protocol (P-to-P messaging via MessageBus + ARegistry), World model (worlds, Ps, events persisted as JSON), and Simulation Loop (LLM-driven phases: ingest → awaken → opine → discuss → evolve → report). Provider-agnostic LLM layer via Vercel AI SDK.

**Tech Stack:** TypeScript, Vercel AI SDK, Vitest, JSON file persistence

## Global Constraints

- Language: TypeScript (strict mode, ESM)
- LLM SDK: Vercel AI SDK (`ai` package) — provider-agnostic
- Testing: Vitest
- No heavy frameworks — custom engine keeps footprint minimal
- Persistence: JSON files at `~/.spo/`
- Prompts: composable `.prompt` text files at `prompts/`
- A2A: in-process only, no HTTP transport
- Logging: `consola` — all output goes through it, never `console.log`

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `src/index.ts`

**Interfaces:**
- Consumes: nothing
- Produces: project skeleton with `pnpm test` working

- [ ] **Step 1: Create package.json**

```json
{
  "name": "spo",
  "version": "0.1.0",
  "type": "module",
  "bin": { "spo": "./dist/index.js" },
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "ai": "^4.0.0",
    "zod": "^3.23.0",
    "consola": "^3.2.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "tsx": "^4.19.0",
    "vitest": "^2.1.0",
    "@types/node": "^22.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create vitest.config.ts**

```ts
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
  },
})
```

- [ ] **Step 4: Create src/index.ts (stub)**

```ts
#!/usr/bin/env node

import { logger } from "./lib/logger"

async function main() {
  logger.info("spo — Simulated Public Opinion")
}

main().catch((err) => logger.error(err))
```

- [ ] **Step 5: Run test suite to verify setup**

Run: `pnpm test`
Expected: no tests found (0 passing)

- [ ] **Step 6: Commit**

```bash
git init && git add -A && git commit -m "chore: scaffold SPO project"
```

---

### Task 2: Logger Module

**Files:**
- Create: `src/lib/logger.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `logger` (consola instance), `createTaskLogger(prefix)` for per-task logging

- [ ] **Step 1: Create the logger module**

```ts
import { createConsola } from "consola"

export const logger = createConsola({
  level: process.env.DEBUG ? 4 : 3,
  formatOptions: {
    date: true,
    colors: true,
  },
})

export function createTaskLogger(task: string) {
  return logger.withTag(task)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/logger.ts && git commit -m "feat: add consola logger module"
```

---

### Task 3: A2A Types

**Files:**
- Create: `src/a2a/types.ts`
- Test: `tests/a2a/types.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `PAgentCard`, `P2PMessage`, `P2PMessageType`, `AgentSkill` types

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import type { PAgentCard, P2PMessage, P2PMessageType } from "../../src/a2a/types"

describe("A2A types", () => {
  it("PAgentCard has required fields", () => {
    const card: PAgentCard = {
      id: "p-1",
      name: "Alex",
      description: "Skeptical reactor from urban district",
      district: "urban",
      group: "activists",
      role: "reactor",
      communicationStyle: ["direct"],
      topics: ["economy", "environment"],
      socialBehavior: "responds when directly affected",
    }
    expect(card.id).toBe("p-1")
    expect(card.role).toBe("reactor")
  })

  it("P2PMessage has required fields", () => {
    const msg: P2PMessage = {
      id: "m-1",
      from: "p-1",
      to: "p-2",
      type: "opinion",
      content: "I disagree with the tax increase",
      context: "event-123",
      timestamp: 1000,
    }
    expect(msg.type).toBe("opinion")
    expect(msg.from).toBe("p-1")
  })

  it("P2PMessageType is a union of valid strings", () => {
    const types: P2PMessageType[] = [
      "opinion", "rebuttal", "proposal", "challenge", "support", "question",
    ]
    expect(types).toContain("opinion")
    expect(types).toContain("challenge")
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/a2a/types.test.ts`
Expected: TypeScript errors or fails — types not defined yet

- [ ] **Step 3: Write minimal implementation**

```ts
export type P2PMessageType =
  | "opinion"
  | "rebuttal"
  | "proposal"
  | "challenge"
  | "support"
  | "question"

export interface PAgentCard {
  id: string
  name: string
  description: string
  district: string
  group: string
  role: string
  communicationStyle: string[]
  topics: string[]
  socialBehavior: string
}

export interface P2PMessage {
  id: string
  from: string
  to: string | string[]
  type: P2PMessageType
  content: string
  context: string
  timestamp: number
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/a2a/types.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/a2a/types.ts tests/a2a/types.test.ts && git commit -m "feat: add A2A types (PAgentCard, P2PMessage)"
```

---

### Task 4: A2A Registry (ARegistry)

**Files:**
- Create: `src/a2a/registry.ts`
- Test: `tests/a2a/registry.test.ts`

**Interfaces:**
- Consumes: `PAgentCard` from src/a2a/types.ts
- Produces: `class ARegistry { register, get, findBySkill, findByDistrict, findByTopic, findByRole, all }`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from "vitest"
import { ARegistry } from "../../src/a2a/registry"
import type { PAgentCard } from "../../src/a2a/types"

describe("ARegistry", () => {
  let registry: ARegistry
  const card1: PAgentCard = {
    id: "p-1", name: "Alex", description: "Skeptical reactor",
    district: "urban", group: "activists", role: "reactor",
    communicationStyle: ["direct"], topics: ["economy", "tax"],
    socialBehavior: "responds when directly affected",
  }
  const card2: PAgentCard = {
    id: "p-2", name: "Kim", description: "Persuasive politician",
    district: "urban", group: "council", role: "politician",
    communicationStyle: ["persuasive"], topics: ["economy", "education"],
    socialBehavior: "seeks coalitions",
  }
  const card3: PAgentCard = {
    id: "p-3", name: "Jordan", description: "Neutral mediator",
    district: "rural", group: "farmers", role: "mediator",
    communicationStyle: ["analytical"], topics: ["land", "water"],
    socialBehavior: "avoids conflict",
  }

  beforeEach(() => {
    registry = new ARegistry()
  })

  it("registers and retrieves a card", () => {
    registry.register(card1)
    expect(registry.get("p-1")).toEqual(card1)
  })

  it("returns null for unknown id", () => {
    expect(registry.get("p-99")).toBeNull()
  })

  it("returns all registered cards", () => {
    registry.register(card1)
    registry.register(card2)
    expect(registry.all()).toHaveLength(2)
  })

  it("finds cards by role", () => {
    registry.register(card1)
    registry.register(card2)
    registry.register(card3)
    const result = registry.findByRole("reactor")
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe("p-1")
  })

  it("finds cards by district", () => {
    registry.register(card1)
    registry.register(card2)
    registry.register(card3)
    const result = registry.findByDistrict("urban")
    expect(result).toHaveLength(2)
  })

  it("finds cards by topic", () => {
    registry.register(card1)
    registry.register(card2)
    registry.register(card3)
    const result = registry.findByTopic("economy")
    expect(result).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/a2a/registry.test.ts`
Expected: FAIL — ARegistry not defined

- [ ] **Step 3: Write minimal implementation**

```ts
import type { PAgentCard } from "./types"

export class ARegistry {
  private cards = new Map<string, PAgentCard>()

  register(card: PAgentCard): void {
    this.cards.set(card.id, card)
  }

  get(id: string): PAgentCard | null {
    return this.cards.get(id) ?? null
  }

  all(): PAgentCard[] {
    return Array.from(this.cards.values())
  }

  findByRole(role: string): PAgentCard[] {
    return this.all().filter((c) => c.role === role)
  }

  findByDistrict(district: string): PAgentCard[] {
    return this.all().filter((c) => c.district === district)
  }

  findByTopic(topic: string): PAgentCard[] {
    return this.all().filter((c) =>
      c.topics.some((t) => t.toLowerCase().includes(topic.toLowerCase())),
    )
  }

  find(query: Partial<PAgentCard>): PAgentCard[] {
    return this.all().filter((c) =>
      Object.entries(query).every(([key, val]) => (c as any)[key] === val),
    )
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/a2a/registry.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/a2a/registry.ts tests/a2a/registry.test.ts && git commit -m "feat: add ARegistry for P agent card lookup"
```

---

### Task 5: MessageBus

**Files:**
- Create: `src/a2a/bus.ts`
- Test: `tests/a2a/bus.test.ts`

**Interfaces:**
- Consumes: `P2PMessage` from src/a2a/types.ts
- Produces: `class MessageBus { send, subscribe, unsubscribe, getMessages }`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from "vitest"
import { MessageBus } from "../../src/a2a/bus"
import type { P2PMessage } from "../../src/a2a/types"

describe("MessageBus", () => {
  let bus: MessageBus

  beforeEach(() => {
    bus = new MessageBus()
  })

  it("delivers message to subscriber", () => {
    const received: P2PMessage[] = []
    bus.subscribe("p-2", (msg) => received.push(msg))

    const msg: P2PMessage = {
      id: "m-1", from: "p-1", to: "p-2", type: "opinion",
      content: "hello", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(1)
    expect(received[0].content).toBe("hello")
  })

  it("does not deliver to non-recipient", () => {
    const received: P2PMessage[] = []
    bus.subscribe("p-3", (msg) => received.push(msg))

    const msg: P2PMessage = {
      id: "m-1", from: "p-1", to: "p-2", type: "opinion",
      content: "hello", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(0)
  })

  it("delivers broadcast messages to all subscribers", () => {
    const received: P2PMessage[] = []
    bus.subscribe("p-1", (msg) => received.push(msg))
    bus.subscribe("p-2", (msg) => received.push(msg))

    const msg: P2PMessage = {
      id: "m-1", from: "p-3", to: "all", type: "opinion",
      content: "broadcast", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(2)
  })

  it("unsubscribes a recipient", () => {
    const received: P2PMessage[] = []
    const unsub = bus.subscribe("p-1", (msg) => received.push(msg))
    unsub()
    const msg: P2PMessage = {
      id: "m-1", from: "p-2", to: "p-1", type: "opinion",
      content: "test", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(0)
  })

  it("returns message history", () => {
    const msg: P2PMessage = {
      id: "m-1", from: "p-1", to: "p-2", type: "opinion",
      content: "test", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(bus.getMessages()).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/a2a/bus.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import type { P2PMessage } from "./types"

type Subscriber = (msg: P2PMessage) => void

export class MessageBus {
  private subscribers = new Map<string, Set<Subscriber>>()
  private history: P2PMessage[] = []

  subscribe(pId: string, callback: Subscriber): () => void {
    if (!this.subscribers.has(pId)) {
      this.subscribers.set(pId, new Set())
    }
    this.subscribers.get(pId)!.add(callback)
    return () => {
      this.subscribers.get(pId)?.delete(callback)
    }
  }

  send(message: P2PMessage): void {
    this.history.push(message)
    if (message.to === "all") {
      for (const subs of this.subscribers.values()) {
        subs.forEach((cb) => cb(message))
      }
    } else {
      const targets = Array.isArray(message.to) ? message.to : [message.to]
      for (const target of targets) {
        this.subscribers.get(target)?.forEach((cb) => cb(message))
      }
    }
  }

  getMessages(): P2PMessage[] {
    return this.history
  }

  getMessagesForP(pId: string): P2PMessage[] {
    return this.history.filter(
      (m) => m.from === pId || m.to === "all" || m.to === pId || (Array.isArray(m.to) && m.to.includes(pId)),
    )
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/a2a/bus.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/a2a/bus.ts tests/a2a/bus.test.ts && git commit -m "feat: add MessageBus for in-process P2P message routing"
```

---

### Task 6: World and P Model Types

**Files:**
- Create: `src/world/types.ts`
- Test: `tests/world/types.test.ts`

**Interfaces:**
- Consumes: `PAgentCard` from src/a2a/types.ts
- Produces: `P`, `World`, `Event`, `District`, `Group` types

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import type { P, World, Event } from "../../src/world/types"

describe("World types", () => {
  it("P has prompt-defined personality fields", () => {
    const p: P = {
      id: "p-1",
      name: "Alex",
      role: "reactor",
      district: "urban",
      group: "activists",
      personality: "You are skeptical of authority",
      perspective: "You believe regulation protects people",
      behavior: "You're quiet but opinionated",
      stance: "opposes tax increase",
      memory: [],
    }
    expect(p.id).toBe("p-1")
    expect(p.stance).toBe("opposes tax increase")
  })

  it("World has districts, groups, ps, timeline", () => {
    const world: World = {
      id: "w-1",
      name: "Small Town USA",
      created: Date.now(),
      districts: [{ id: "d-1", name: "Northside", description: "Working class area" }],
      groups: [{ id: "g-1", name: "Small Business Owners", description: "Local shop owners" }],
      ps: [],
      timeline: [],
      activeTopics: ["economy"],
      history: "",
    }
    expect(world.districts).toHaveLength(1)
    expect(world.ps).toHaveLength(0)
  })

  it("Event has id, type, content, timestamp", () => {
    const event: Event = {
      id: "e-1",
      type: "user-input",
      content: "New tax policy announced",
      timestamp: Date.now(),
    }
    expect(event.type).toBe("user-input")
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/world/types.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
export interface District {
  id: string
  name: string
  description: string
}

export interface Group {
  id: string
  name: string
  description: string
}

export interface Event {
  id: string
  type: "user-input" | "discussion" | "report"
  content: string
  timestamp: number
}

export interface P extends Record<string, unknown> {
  id: string
  name: string
  role: string
  district: string
  group: string
  personality: string
  perspective: string
  behavior: string
  stance: string
  memory: string[]
}

export interface World {
  id: string
  name: string
  created: number
  districts: District[]
  groups: Group[]
  ps: P[]
  timeline: Event[]
  activeTopics: string[]
  history: string
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/world/types.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/world/types.ts tests/world/types.test.ts && git commit -m "feat: add World and P model types"
```

---

### Task 7: Provider Config

**Files:**
- Create: `src/provider/config.ts`
- Test: `tests/provider/config.test.ts`

**Interfaces:**
- Consumes: nothing (uses node:fs, node:path)
- Produces: `interface ProviderConfig`, `loadConfig()`, `saveConfig()`, `getProvider()`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach, afterEach } from "vitest"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import { loadConfig, saveConfig, getProvider, CONFIG_PATH } from "../../src/provider/config"

describe("Provider config", () => {
  const testDir = path.join(os.tmpdir(), "spo-test-" + Date.now())
  const testConfigPath = path.join(testDir, "spo-config.json")

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true })
    process.env.SPO_CONFIG_PATH = testConfigPath
  })

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true })
    delete process.env.SPO_CONFIG_PATH
  })

  it("loadConfig returns null when no config exists", () => {
    expect(loadConfig()).toBeNull()
  })

  it("saveConfig writes and loadConfig reads back", () => {
    const config = { provider: "openai", apiKey: "sk-test", baseUrl: "" }
    saveConfig(config)
    const loaded = loadConfig()
    expect(loaded).toEqual(config)
  })

  it("getProvider returns config values", () => {
    const config = { provider: "anthropic", apiKey: "sk-ant-test", baseUrl: "" }
    saveConfig(config)
    const result = getProvider()
    expect(result?.provider).toBe("anthropic")
    expect(result?.apiKey).toBe("sk-ant-test")
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/provider/config.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import fs from "node:fs"
import path from "node:path"
import os from "node:os"

const SPO_DIR = path.join(os.homedir(), ".spo")
export const CONFIG_PATH = process.env.SPO_CONFIG_PATH || path.join(SPO_DIR, "config.json")

export interface ProviderConfig {
  provider: "openai" | "anthropic" | "openai-compatible"
  apiKey: string
  baseUrl: string
}

export function ensureSpoDir(): void {
  if (!fs.existsSync(SPO_DIR)) {
    fs.mkdirSync(SPO_DIR, { recursive: true })
  }
}

export function saveConfig(config: ProviderConfig): void {
  ensureSpoDir()
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8")
}

export function loadConfig(): ProviderConfig | null {
  try {
    const data = fs.readFileSync(CONFIG_PATH, "utf-8")
    return JSON.parse(data) as ProviderConfig
  } catch {
    return null
  }
}

export function getProvider(): ProviderConfig | null {
  return loadConfig()
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/provider/config.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/provider/config.ts tests/provider/config.test.ts && git commit -m "feat: add LLM provider config (save/load)"
```

---

### Task 8: LLM Provider Layer

**Files:**
- Create: `src/provider/provider.ts`
- Test: `tests/provider/provider.test.ts`

**Interfaces:**
- Consumes: `ProviderConfig`, `loadConfig` from src/provider/config.ts
- Produces: `createProvider()`, `generateText()`, `generateJson()`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import { createProvider } from "../../src/provider/provider"

describe("Provider", () => {
  it("createProvider throws if no config", () => {
    expect(() => createProvider()).toThrow("No LLM provider configured")
  })

  it("createProvider creates OpenAI provider with config", () => {
    const provider = createProvider({ provider: "openai", apiKey: "sk-test", baseUrl: "" })
    expect(provider).toBeDefined()
  })

  it("createProvider creates openai-compatible provider with baseUrl", () => {
    const provider = createProvider({
      provider: "openai-compatible",
      apiKey: "sk-test",
      baseUrl: "http://localhost:11434/v1",
    })
    expect(provider).toBeDefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/provider/provider.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import { createOpenAI } from "@ai-sdk/openai"
import { createAnthropic } from "@ai-sdk/anthropic"
import type { ProviderConfig } from "./config"

export type LLMProvider = ReturnType<typeof createOpenAI>

export function createProvider(config?: ProviderConfig): LLMProvider {
  if (!config) {
    throw new Error("No LLM provider configured. Run `spo provider set` first.")
  }

  switch (config.provider) {
    case "openai":
      return createOpenAI({ apiKey: config.apiKey })
    case "anthropic":
      return createAnthropic({ apiKey: config.apiKey })
    case "openai-compatible":
      return createOpenAI({ baseURL: config.baseUrl, apiKey: config.apiKey })
    default:
      throw new Error(`Unsupported provider: ${config}`)
  }
}
```

Note: Add `@ai-sdk/openai` and `@ai-sdk/anthropic` to `package.json` dependencies.

- [ ] **Step 4: Update package.json**

Add to `dependencies`:
```json
"@ai-sdk/openai": "^1.0.0",
"@ai-sdk/anthropic": "^1.0.0"
```

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm install && pnpm test tests/provider/provider.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/provider/provider.ts tests/provider/provider.test.ts package.json && git commit -m "feat: add LLM provider layer (OpenAI, Anthropic, OpenAI-compatible)"
```

---

### Task 9: Prompt Loader

**Files:**
- Create: `src/lib/prompt-loader.ts`
- Test: `tests/lib/prompt-loader.test.ts`

**Interfaces:**
- Consumes: nothing (reads from prompts/ directory)
- Produces: `loadPromptFragment(path)`, `composePrompt(p, world)`

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Create prompt fragments**

Create `prompts/roles/reactor.prompt`:
```text
You are a reactor. You observe events and provide your personal opinion when something affects you or your community.
```

Create `prompts/system/base.prompt`:
```text
You are a participant in a public opinion simulation. Your name is {{name}}.
You live in {{district}} and are part of the {{group}} group.
Your role is: {{role}}

{{personality}}
{{perspective}}
{{behavior}}

Current world context: {{worldHistory}}
Current topics: {{activeTopics}}
```

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm test tests/lib/prompt-loader.test.ts`
Expected: FAIL

- [ ] **Step 4: Write minimal implementation**

```ts
import fs from "node:fs"
import path from "node:path"
import type { P } from "../world/types"

const PROMPTS_DIR = path.resolve(process.cwd(), "prompts")

export function loadPromptFragment(relativePath: string): string {
  const fullPath = path.join(PROMPTS_DIR, relativePath)
  return fs.readFileSync(fullPath, "utf-8").trim()
}

export interface PromptContext {
  worldHistory: string
  activeTopics: string[]
}

export function composePrompt(p: P, context: PromptContext): string {
  const base = loadPromptFragment("system/base.prompt")
  const roleFragment = loadPromptFragment(`roles/${p.role}.prompt`)
  const districtFragment = loadPromptFragment(`districts/${p.district}.prompt`)
  const groupFragment = loadPromptFragment(`groups/${p.group}.prompt`)

  const allFragments = [base, roleFragment, districtFragment, groupFragment].filter(Boolean)

  return allFragments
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
}
```

- [ ] **Step 5: Create district and group prompt fragments**

Create `prompts/districts/urban.prompt`:
```text
You live in an urban district — dense, diverse, fast-paced. You're exposed to many viewpoints daily.
```

Create `prompts/groups/activists.prompt`:
```text
You are part of an activist group. You push for change and hold institutions accountable.
```

- [ ] **Step 6: Run test to verify it passes**

Run: `pnpm test tests/lib/prompt-loader.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/lib/prompt-loader.ts tests/lib/prompt-loader.test.ts prompts/ && git commit -m "feat: add prompt loader and composable prompt fragments"
```

---

### Task 10: World Manager (CRUD + Persistence)

**Files:**
- Create: `src/world/manager.ts`
- Test: `tests/world/manager.test.ts`

**Interfaces:**
- Consumes: `World`, `P`, `Event` from src/world/types.ts
- Produces: `class WorldManager { create, load, save, list, delete, addEvent, addP, removeP }`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach, afterEach } from "vitest"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import { WorldManager } from "../../src/world/manager"
import type { World, P, Event } from "../../src/world/types"

describe("WorldManager", () => {
  const testDir = path.join(os.tmpdir(), "spo-worlds-" + Date.now())
  let manager: WorldManager

  beforeEach(() => {
    process.env.SPO_WORLDS_DIR = testDir
    manager = new WorldManager()
  })

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true })
    delete process.env.SPO_WORLDS_DIR
  })

  it("creates and saves a world", () => {
    const world = manager.create("Test Town")
    expect(world.id).toBeTruthy()
    expect(world.name).toBe("Test Town")
    expect(world.ps).toEqual([])

    const loaded = manager.load(world.id)
    expect(loaded?.name).toBe("Test Town")
  })

  it("load returns null for unknown id", () => {
    expect(manager.load("nonexistent")).toBeNull()
  })

  it("lists all worlds", () => {
    manager.create("World A")
    manager.create("World B")
    const list = manager.list()
    expect(list).toHaveLength(2)
  })

  it("adds a P to a world", () => {
    const world = manager.create("Test")
    const p: P = {
      id: "p-1", name: "Alex", role: "reactor",
      district: "urban", group: "activists",
      personality: "test", perspective: "test", behavior: "test",
      stance: "neutral", memory: [],
    }
    manager.addP(world.id, p)
    const loaded = manager.load(world.id)!
    expect(loaded.ps).toHaveLength(1)
    expect(loaded.ps[0].name).toBe("Alex")
  })

  it("removes a P from a world", () => {
    const world = manager.create("Test")
    const p: P = {
      id: "p-1", name: "Alex", role: "reactor",
      district: "urban", group: "activists",
      personality: "test", perspective: "test", behavior: "test",
      stance: "neutral", memory: [],
    }
    manager.addP(world.id, p)
    manager.removeP(world.id, "p-1")
    const loaded = manager.load(world.id)!
    expect(loaded.ps).toHaveLength(0)
  })

  it("adds an event to timeline", () => {
    const world = manager.create("Test")
    const event: Event = { id: "e-1", type: "user-input", content: "tax news", timestamp: 1 }
    manager.addEvent(world.id, event)
    const loaded = manager.load(world.id)!
    expect(loaded.timeline).toHaveLength(1)
    expect(loaded.timeline[0].content).toBe("tax news")
  })

  it("deletes a world", () => {
    const world = manager.create("Test")
    manager.delete(world.id)
    expect(manager.load(world.id)).toBeNull()
    expect(manager.list()).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/world/manager.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import type { World, P, Event } from "./types"

const WORLDS_DIR = process.env.SPO_WORLDS_DIR || path.join(os.homedir(), ".spo", "worlds")

export class WorldManager {
  private ensureDir(): void {
    if (!fs.existsSync(WORLDS_DIR)) {
      fs.mkdirSync(WORLDS_DIR, { recursive: true })
    }
  }

  private filePath(id: string): string {
    return path.join(WORLDS_DIR, `${id}.json`)
  }

  create(name: string, seed?: Partial<World>): World {
    this.ensureDir()
    const world: World = {
      id: crypto.randomUUID().slice(0, 8),
      name,
      created: Date.now(),
      districts: seed?.districts ?? [],
      groups: seed?.groups ?? [],
      ps: seed?.ps ?? [],
      timeline: [],
      activeTopics: [],
      history: "",
      ...seed,
    }
    this.save(world)
    return world
  }

  save(world: World): void {
    this.ensureDir()
    fs.writeFileSync(this.filePath(world.id), JSON.stringify(world, null, 2), "utf-8")
  }

  load(id: string): World | null {
    try {
      const data = fs.readFileSync(this.filePath(id), "utf-8")
      return JSON.parse(data) as World
    } catch {
      return null
    }
  }

  list(): { id: string; name: string; created: number; pCount: number }[] {
    this.ensureDir()
    const files = fs.readdirSync(WORLDS_DIR).filter((f) => f.endsWith(".json"))
    return files.map((f) => {
      const data = JSON.parse(fs.readFileSync(path.join(WORLDS_DIR, f), "utf-8"))
      return { id: data.id, name: data.name, created: data.created, pCount: data.ps.length }
    })
  }

  addP(worldId: string, p: P): void {
    const world = this.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)
    world.ps.push(p)
    this.save(world)
  }

  removeP(worldId: string, pId: string): void {
    const world = this.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)
    world.ps = world.ps.filter((p) => p.id !== pId)
    this.save(world)
  }

  addEvent(worldId: string, event: Event): void {
    const world = this.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)
    world.timeline.push(event)
    this.save(world)
  }

  delete(id: string): void {
    const filePath = this.filePath(id)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/world/manager.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/world/manager.ts tests/world/manager.test.ts && git commit -m "feat: add WorldManager with CRUD and JSON persistence"
```

---

### Task 11: Simulation Loop — AWAKEN Phase

**Files:**
- Create: `src/simulation/awaken.ts`
- Create: `src/lib/llm.ts`
- Test: `tests/simulation/awaken.test.ts`

**Interfaces:**
- Consumes: `P`, `Event`, `World` from src/world/types.ts; `ARegistry` from src/a2a/registry.ts; `createProvider` from src/provider/provider.ts
- Produces: `function awaken(world, event, registry, provider) => P[]` — returns subset of Ps that should react

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import { awaken } from "../../src/simulation/awaken"
import type { World, P, Event } from "../../src/world/types"
import { ARegistry } from "../../src/a2a/registry"
import type { PAgentCard } from "../../src/a2a/types"

describe("awaken", () => {
  it("returns a subset of Ps that react to the event", async () => {
    const world: World = {
      id: "w-1", name: "Test", created: 0,
      districts: [], groups: [],
      ps: [
        { id: "p-1", name: "Alex", role: "reactor", district: "urban", group: "a",
          personality: "skeptical", perspective: "pro-regulation", behavior: "quiet",
          stance: "neutral", memory: [] },
        { id: "p-2", name: "Kim", role: "reactor", district: "rural", group: "b",
          personality: "enthusiastic", perspective: "pro-growth", behavior: "talkative",
          stance: "neutral", memory: [] },
      ],
      timeline: [], activeTopics: [], history: "",
    }
    const event: Event = { id: "e-1", type: "user-input", content: "New tax policy proposed", timestamp: 1 }
    const registry = new ARegistry()
    for (const p of world.ps) {
      registry.register({
        id: p.id, name: p.name, description: p.personality,
        district: p.district, group: p.group, role: p.role,
        communicationStyle: [], topics: ["tax"], socialBehavior: "",
      } as PAgentCard)
    }

    // Mock: pass a function that always returns [all Ps]
    const mockSelect = async () => world.ps
    const result = await awaken(world, event, registry, mockSelect)
    expect(result.length).toBeGreaterThan(0)
    expect(result[0].id).toBeDefined()
  })
})
```

- [ ] **Step 2: Create src/lib/llm.ts**

```ts
import { generateText } from "ai"
import { createProvider, type LLMProvider } from "../provider/provider"
import { loadConfig } from "../provider/config"

export async function callLLM(system: string, prompt: string, model = "gpt-4o-mini"): Promise<string> {
  const config = loadConfig()
  const provider = createProvider(config ?? undefined)
  const { text } = await generateText({
    model: provider.languageModel(model),
    system,
    prompt,
  })
  return text
}

export async function callLLMStructured<T>(system: string, prompt: string, model = "gpt-4o-mini"): Promise<T> {
  const text = await callLLM(system, prompt, model)
  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error(`LLM returned non-JSON: ${text.slice(0, 200)}`)
  }
}
```

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm test tests/simulation/awaken.test.ts`
Expected: FAIL — awaken not defined

- [ ] **Step 4: Write minimal implementation**

```ts
import type { P, World, Event } from "../world/types"
import type { ARegistry } from "../a2a/registry"

type SelectFn = (ps: P[], event: Event) => Promise<P[]>

export async function awaken(
  world: World,
  event: Event,
  registry: ARegistry,
  selectPs: SelectFn,
): Promise<P[]> {
  if (world.ps.length === 0) return []

  // Use the provided select function to determine who reacts
  return selectPs(world.ps, event)
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm test tests/simulation/awaken.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/simulation/awaken.ts src/lib/llm.ts tests/simulation/awaken.test.ts && git commit -m "feat: add AWAKEN phase with LLM helper"
```

---

### Task 12: OPINE Phase

**Files:**
- Create: `src/simulation/opine.ts`
- Test: `tests/simulation/opine.test.ts`

**Interfaces:**
- Consumes: `P`, `Event` from types; `composePrompt` from prompt-loader
- Produces: `type Opinion = { pId, content, type }`, `function opine(ps, event, compose) => Opinion[]`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import { opine, type Opinion } from "../../src/simulation/opine"
import type { P, Event } from "../../src/world/types"

describe("opine", () => {
  it("generates opinions for awakened Ps", async () => {
    const ps: P[] = [
      { id: "p-1", name: "Alex", role: "reactor", district: "urban", group: "a",
        personality: "skeptical", perspective: "pro-regulation", behavior: "quiet",
        stance: "neutral", memory: [] },
    ]
    const event: Event = { id: "e-1", type: "user-input", content: "Tax increase", timestamp: 1 }
    const mockGenerate = async (p: P, ev: Event) => ({
      pId: p.id,
      content: "I oppose tax increases",
      type: "opinion" as const,
    })
    const results = await opine(ps, event, mockGenerate)
    expect(results).toHaveLength(1)
    expect(results[0].pId).toBe("p-1")
    expect(results[0].content).toBeTruthy()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/simulation/opine.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import type { P, Event } from "../world/types"

export interface Opinion {
  pId: string
  content: string
  type: "opinion" | "rebuttal" | "proposal" | "challenge" | "support" | "question"
}

type OpinionGenerator = (p: P, event: Event, contextMessages: string[]) => Promise<Opinion>

export async function opine(
  ps: P[],
  event: Event,
  generateOpinion: OpinionGenerator,
  contextMessages: string[] = [],
): Promise<Opinion[]> {
  return Promise.all(ps.map((p) => generateOpinion(p, event, contextMessages)))
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/simulation/opine.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/simulation/opine.ts tests/simulation/opine.test.ts && git commit -m "feat: add OPINE phase for generating P opinions"
```

---

### Task 13: DISCUSS + EVOLVE Phases

**Files:**
- Create: `src/simulation/discuss.ts`
- Create: `src/simulation/evolve.ts`
- Test: `tests/simulation/discuss.test.ts`
- Test: `tests/simulation/evolve.test.ts`

**Interfaces:**
- Consumes: `P2PMessage`, `Opinion` from opine; `MessageBus`; `ARegistry`
- Produces: `discuss(messageBus, registry, opinions) => P2PMessage[]`, `evolve(ps, messages) => P[]` (updated Ps)

- [ ] **Step 1: Write the failing discuss test**

```ts
import { describe, it, expect } from "vitest"
import { discuss } from "../../src/simulation/discuss"
import { MessageBus } from "../../src/a2a/bus"
import { ARegistry } from "../../src/a2a/registry"
import type { Opinion } from "../../src/simulation/opine"
import type { PAgentCard } from "../../src/a2a/types"

describe("discuss", () => {
  it("fans out opinions and returns response messages", async () => {
    const bus = new MessageBus()
    const registry = new ARegistry()
    registry.register({
      id: "p-1", name: "Alex", description: "reactor",
      district: "urban", group: "a", role: "reactor",
      communicationStyle: ["direct"], topics: ["tax"], socialBehavior: "",
    })
    registry.register({
      id: "p-2", name: "Kim", description: "politician",
      district: "urban", group: "a", role: "politician",
      communicationStyle: ["persuasive"], topics: ["tax"], socialBehavior: "",
    })

    const opinions: Opinion[] = [
      { pId: "p-1", content: "Tax increase hurts small business", type: "opinion" },
    ]

    const mockRespond = async () => [
      { id: "m-1", from: "p-2", to: "p-1", type: "rebuttal" as const,
        content: "But it funds schools", context: "e-1", timestamp: 1 },
    ]

    const messages = await discuss(bus, registry, opinions, "e-1", mockRespond)
    expect(messages.length).toBeGreaterThan(0)
    expect(bus.getMessages().length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: Write the failing evolve test**

```ts
import { describe, it, expect } from "vitest"
import { evolve } from "../../src/simulation/evolve"
import type { P } from "../../src/world/types"
import type { P2PMessage } from "../../src/a2a/types"

describe("evolve", () => {
  it("updates P stances based on messages received", async () => {
    const ps: P[] = [
      { id: "p-1", name: "Alex", role: "reactor", district: "urban", group: "a",
        personality: "easily persuaded", perspective: "open-minded", behavior: "flexible",
        stance: "supports tax", memory: [] },
    ]
    const messages: P2PMessage[] = [
      { id: "m-1", from: "p-2", to: "p-1", type: "rebuttal",
        content: "Taxes hurt the poor most", context: "e-1", timestamp: 1 },
    ]
    const mockUpdate = async (p: P, msgs: P2PMessage[]) => ({
      ...p,
      stance: "opposes tax",
      memory: [...p.memory, "Heard argument: taxes hurt the poor"],
    })
    const updated = await evolve(ps, messages, mockUpdate)
    expect(updated[0].stance).toBe("opposes tax")
    expect(updated[0].memory).toHaveLength(1)
  })
})
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `pnpm test tests/simulation/discuss.test.ts tests/simulation/evolve.test.ts`
Expected: FAIL

- [ ] **Step 4: Write minimal discuss implementation**

```ts
import type { P2PMessage } from "../a2a/types"
import { MessageBus } from "../a2a/bus"
import { ARegistry } from "../a2a/registry"
import type { Opinion } from "./opine"

type DiscussGenerator = (opinions: Opinion[], registry: ARegistry) => Promise<P2PMessage[]>

export async function discuss(
  bus: MessageBus,
  registry: ARegistry,
  opinions: Opinion[],
  context: string,
  generateResponses: DiscussGenerator,
): Promise<P2PMessage[]> {
  const responses = await generateResponses(opinions, registry)
  for (const msg of responses) {
    bus.send(msg)
  }
  return responses
}
```

- [ ] **Step 5: Write minimal evolve implementation**

```ts
import type { P } from "../world/types"
import type { P2PMessage } from "../a2a/types"

type EvolveFn = (p: P, relevantMessages: P2PMessage[]) => Promise<P>

export async function evolve(
  ps: P[],
  allMessages: P2PMessage[],
  updateP: EvolveFn,
): Promise<P[]> {
  return Promise.all(
    ps.map((p) => {
      const relevantMessages = allMessages.filter(
        (m) => m.to === "all" || m.to === p.id || (Array.isArray(m.to) && m.to.includes(p.id)),
      )
      return relevantMessages.length > 0 ? updateP(p, relevantMessages) : p
    }),
  )
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `pnpm test tests/simulation/discuss.test.ts tests/simulation/evolve.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/simulation/discuss.ts src/simulation/evolve.ts tests/simulation/discuss.test.ts tests/simulation/evolve.test.ts && git commit -m "feat: add DISCUSS and EVOLVE phases"
```

---

### Task 14: REPORTER Phase

**Files:**
- Create: `src/simulation/reporter.ts`
- Test: `tests/simulation/reporter.test.ts`

**Interfaces:**
- Consumes: `World`, `Opinion[]`, `P2PMessage[]`
- Produces: `function report() => string` (round summary text)

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import { report } from "../../src/simulation/reporter"

describe("reporter", () => {
  it("generates a summary of the round", async () => {
    const summary = await report(
      { name: "Test Town", history: "Town is calm", activeTopics: ["tax"], ps: [], timeline: [], id: "", created: 0, districts: [], groups: [] },
      [{ pId: "p-1", content: "I oppose the tax", type: "opinion" }],
      [],
      async () => "This week, opinion split along urban/rural lines. Alex opposed the tax. Debate expected next week.",
    )
    expect(summary).toContain("week")
    expect(summary.length).toBeGreaterThan(20)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/simulation/reporter.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import type { World } from "../world/types"
import type { Opinion } from "./opine"
import type { P2PMessage } from "../a2a/types"

type ReportGenerator = (context: string) => Promise<string>

export async function report(
  world: Pick<World, "name" | "history" | "activeTopics">,
  opinions: Opinion[],
  messages: P2PMessage[],
  generate: ReportGenerator,
): Promise<string> {
  const context = [
    `World: ${world.name}`,
    `Background: ${world.history}`,
    `Active topics: ${world.activeTopics.join(", ")}`,
    `Opinions this round: ${opinions.length}`,
    `Messages exchanged: ${messages.length}`,
    `Opinion summary: ${opinions.map((o) => `${o.pId} (${o.type}): ${o.content}`).join("\n")}`,
  ].join("\n")

  return generate(context)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/simulation/reporter.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/simulation/reporter.ts tests/simulation/reporter.test.ts && git commit -m "feat: add REPORTER phase for round summaries"
```

---

### Task 15: Simulation Loop — Full Orchestration

**Files:**
- Create: `src/simulation/loop.ts`
- Test: `tests/simulation/loop.test.ts`

**Interfaces:**
- Consumes: all previous tasks (WorldManager, ARegistry, MessageBus, awaken, opine, discuss, evolve, report, prompt-loader, provider)
- Produces: `class Simulation { run(worldId, event, rounds) => RoundResult[] }`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import { Simulation } from "../../src/simulation/loop"
import { WorldManager } from "../../src/world/manager"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"

describe("Simulation", () => {
  it("runs a full simulation loop", async () => {
    const testDir = path.join(os.tmpdir(), "spo-loop-" + Date.now())
    process.env.SPO_WORLDS_DIR = testDir

    const manager = new WorldManager()
    const sim = new Simulation(manager)
    const world = manager.create("Test Town", {
      districts: [{ id: "d-1", name: "Urban", description: "City" }],
      groups: [{ id: "g-1", name: "Activists", description: "Active" }],
    })
    manager.addP(world.id, {
      id: "p-1", name: "Alex", role: "reactor", district: "Urban", group: "Activists",
      personality: "skeptical", perspective: "pro-regulation", behavior: "quiet",
      stance: "neutral", memory: [],
    })

    const results = await sim.run(world.id, "New tax policy announced", 2)
    expect(results.length).toBe(2)
    expect(results[0].round).toBe(1)
    expect(results[0].summary).toBeTruthy()
    expect(results[1].round).toBe(2)

    fs.rmSync(testDir, { recursive: true, force: true })
    delete process.env.SPO_WORLDS_DIR
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/simulation/loop.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import { WorldManager } from "../world/manager"
import { ARegistry } from "../a2a/registry"
import { MessageBus } from "../a2a/bus"
import { awaken } from "./awaken"
import { opine, type Opinion } from "./opine"
import { discuss } from "./discuss"
import { evolve } from "./evolve"
import { report } from "./reporter"
import type { P2PMessage } from "../a2a/types"
import type { Event, P } from "../world/types"
import { callLLM } from "../lib/llm"
import { composePrompt } from "../lib/prompt-loader"

export interface RoundResult {
  round: number
  opinions: Opinion[]
  messages: P2PMessage[]
  summary: string
}

export class Simulation {
  constructor(private manager: WorldManager) {}

  async run(worldId: string, eventInput: string, rounds: number): Promise<RoundResult[]> {
    const world = this.manager.load(worldId)
    if (!world) throw new Error(`World ${worldId} not found`)

    const event: Event = {
      id: `e-${Date.now()}`,
      type: "user-input",
      content: eventInput,
      timestamp: Date.now(),
    }
    this.manager.addEvent(worldId, event)

    const registry = new ARegistry()
    const bus = new MessageBus()

    // Register all Ps with ARegistry
    for (const p of world.ps) {
      registry.register({
        id: p.id, name: p.name, description: p.personality,
        district: p.district, group: p.group, role: p.role,
        communicationStyle: [], topics: world.activeTopics, socialBehavior: p.behavior,
      })
    }

    const results: RoundResult[] = []

    for (let i = 0; i < rounds; i++) {
      // AWAKEN: select relevant Ps via LLM
      const awakened = await awaken(world, event, registry, async (ps, ev) => {
        const response = await callLLM(
          "You are a simulation director. Select which agents would react to this event. Return a JSON array of agent ids.",
          `Event: ${ev.content}\nAgents: ${JSON.stringify(ps.map((p) => ({ id: p.id, role: p.role, personality: p.personality })))}`,
        )
        try {
          const selected = JSON.parse(response) as string[]
          return ps.filter((p) => selected.includes(p.id))
        } catch {
          return ps.slice(0, Math.ceil(ps.length / 2))
        }
      })

      // OPINE: generate opinions
      const opinions = await opine(awakened, event, async (p, ev, context) => {
        const prompt = composePrompt(p, {
          worldHistory: world.history || "Nothing notable yet.",
          activeTopics: world.activeTopics,
        })
        const response = await callLLM(prompt, `Event: ${ev.content}\nWhat is your opinion?`)
        return { pId: p.id, content: response, type: "opinion" }
      })

      // DISCUSS: fan out opinions, generate responses
      let allMessages: P2PMessage[] = []
      if (opinions.length >= 2) {
        allMessages = await discuss(bus, registry, opinions, event.id, async (ops) => {
          const response = await callLLM(
            "You are a discussion moderator. Given these opinions, generate debate responses between agents. Return a JSON array of messages.",
            JSON.stringify(ops),
          )
          try {
            return JSON.parse(response) as P2PMessage[]
          } catch {
            return []
          }
        })
      }

      // EVOLVE: update stances
      const updatedPs = await evolve(world.ps, allMessages, async (p, msgs) => {
        const response = await callLLM(
          composePrompt(p, {
            worldHistory: world.history || "Nothing notable.",
            activeTopics: world.activeTopics,
          }),
          `You heard these messages: ${msgs.map((m) => `${m.from}: ${m.content}`).join("\n")}\nHas your stance changed? Respond with your new stance.`,
        )
        return {
          ...p,
          stance: response,
          memory: [...p.memory.slice(-20), `Round ${i + 1}: ${response}`],
        }
      })

      // Update world state
      world.ps = updatedPs

      // REPORTER: generate round summary
      const summary = await report(
        world,
        opinions,
        allMessages,
        async (context) => {
          return callLLM(
            "You are an impartial reporter summarizing a week of public opinion.",
            context,
          )
        },
      )

      world.history = summary
      world.activeTopics = [eventInput.slice(0, 50)]

      results.push({ round: i + 1, opinions, messages: allMessages, summary })
    }

    this.manager.save(world)
    return results
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/simulation/loop.test.ts`
Expected: PASS (may require actual LLM API key — test can be integration-level)

- [ ] **Step 5: Commit**

```bash
git add src/simulation/loop.ts tests/simulation/loop.test.ts && git commit -m "feat: add full Simulation loop orchestration"
```

---

### Task 16: CLI Interface

**Files:**
- Create: `src/cli/commands.ts`
- Modify: `src/index.ts`
- Test: `tests/cli/commands.test.ts`

**Interfaces:**
- Consumes: `Simulation`, `WorldManager`, provider config
- Produces: CLI entry point with subcommands

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/cli/commands.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal CLI commands implementation**

```ts
export interface CLIOptions {
  command: string
  world?: string
  event?: string
  rounds: number
  args: string[]
}

export function parseArgs(argv: string[]): CLIOptions {
  const [cmd, ...rest] = argv

  if (!cmd) return { command: "help", rounds: 1, args: [] }

  switch (cmd) {
    case "init":
      return { command: "init", args: rest, rounds: 1 }
    case "list":
      return { command: "list", rounds: 1, args: [] }
    case "provider":
      return { command: "provider-set", args: rest, rounds: 1 }
    case "status":
      return { command: "status", world: rest[0], rounds: 1, args: rest }
    default: {
      // spo <world> <event> <rounds>
      const world = cmd
      const event = rest[0] || ""
      const rounds = parseInt(rest[1], 10) || 1
      return { command: "run", world, event, rounds, args: rest }
    }
  }
}
```

- [ ] **Step 4: Update src/index.ts with full CLI**

```ts
#!/usr/bin/env node
import { parseArgs } from "./cli/commands"
import { WorldManager } from "./world/manager"
import { Simulation } from "./simulation/loop"
import { saveConfig, loadConfig } from "./provider/config"
import { logger } from "./lib/logger"
import type { ProviderConfig } from "./provider/config"

async function main() {
  const argv = process.argv.slice(2)
  const options = parseArgs(argv)
  const manager = new WorldManager()

  switch (options.command) {
    case "init": {
      const name = options.args[0] || "default"
      const world = manager.create(name)
      logger.success(`World "${world.name}" created (id: ${world.id})`)
      logger.info("Now add Ps and run simulations.")
      break
    }
    case "list": {
      const worlds = manager.list()
      if (worlds.length === 0) {
        logger.info("No worlds yet. Run `spo init <name>` to create one.")
      } else {
        for (const w of worlds) {
          logger.info(`${w.id}  ${w.name}  (${w.pCount} Ps, created ${new Date(w.created).toLocaleDateString()})`)
        }
      }
      break
    }
    case "provider-set": {
      const [type, keyOrUrl, extraKey] = options.args
      if (!type || !keyOrUrl) {
        logger.error("Usage: spo provider set <openai|anthropic|openai-compatible> <api-key> [base-url]")
        process.exit(1)
      }
      let config: ProviderConfig
      if (type === "openai-compatible") {
        config = { provider: "openai-compatible", apiKey: extraKey || "", baseUrl: keyOrUrl }
      } else if (type === "openai" || type === "anthropic") {
        config = { provider: type, apiKey: keyOrUrl, baseUrl: "" }
      } else {
        logger.error(`Unknown provider: ${type}`)
        process.exit(1)
      }
      saveConfig(config)
      logger.success(`Provider set to ${type}`)
      break
    }
    case "status": {
      if (!options.world) { logger.error("Usage: spo status <world-id>"); process.exit(1) }
      const world = manager.load(options.world)
      if (!world) { logger.error(`World "${options.world}" not found`); process.exit(1) }
      logger.info(`World: ${world.name}`)
      logger.info(`Ps: ${world.ps.length}`)
      logger.info(`Districts: ${world.districts.length}`)
      logger.info(`Groups: ${world.groups.length}`)
      logger.info(`Events: ${world.timeline.length}`)
      logger.info(`Active topics: ${world.activeTopics.join(", ") || "none"}`)
      break
    }
    case "run": {
      const config = loadConfig()
      if (!config) {
        logger.error("No LLM provider configured. Run `spo provider set` first.")
        process.exit(1)
      }
      const world = manager.load(options.world!)
      if (!world) { logger.error(`World "${options.world}" not found`); process.exit(1) }
      if (world.ps.length === 0) {
        logger.error(`World "${options.world}" has no Ps. Add Ps first or use --generate.`)
        process.exit(1)
      }
      const sim = new Simulation(manager)
      logger.start(`Running ${options.rounds} round(s) on "${world.name}"...`)
      const results = await sim.run(world.id, options.event!, options.rounds)
      for (const r of results) {
        logger.box(`Round ${r.round}`)
        if (r.opinions.length > 0) {
          for (const o of r.opinions.slice(0, 5)) {
            logger.info(`  [${o.pId}] ${o.content.slice(0, 100)}`)
          }
          if (r.opinions.length > 5) logger.info(`  ... and ${r.opinions.length - 5} more`)
        }
        logger.info(`  📰 ${r.summary.slice(0, 200)}`)
      }
      break
    }
    default:
      logger.info("spo — Simulated Public Opinion")
      logger.info("Commands:")
      logger.info("  init <name>              Create a new world")
      logger.info("  list                     List worlds")
      logger.info("  <world> <event> [rounds] Run simulation")
      logger.info("  status <world>           Show world details")
      logger.info("  provider set <type> <key> Configure LLM provider")
  }
}

main().catch((err) => logger.error(err))
```

- [ ] **Step 5: Run all tests**

Run: `pnpm test`
Expected: All tests pass

- [ ] **Step 6: Manual smoke test**

Run:
```bash
pnpm dev init testworld
pnpm dev provider set openai-compatible http://localhost:11434/v1 ""
# or with real key:
pnpm dev provider set openai sk-your-key
```
Expected: Commands work

- [ ] **Step 7: Commit**

```bash
git add src/index.ts src/cli/commands.ts tests/cli/commands.test.ts && git commit -m "feat: add CLI interface with all commands"
```

---

### Task 17: World Presets and Generator

**Files:**
- Create: `src/world/presets.ts`
- Create: `src/world/generator.ts`
- Test: `tests/world/presets.test.ts`

**Interfaces:**
- Consumes: `WorldManager`, `World`/`P` types
- Produces: `getPreset(name) => Partial<World>`, `generateWorld(description, manager) => World`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest"
import { getPreset, listPresets } from "../../src/world/presets"

describe("World presets", () => {
  it("lists available presets", () => {
    const presets = listPresets()
    expect(presets.length).toBeGreaterThan(0)
  })

  it("getPreset returns a preset by name", () => {
    const preset = getPreset("small-town")
    expect(preset).toBeTruthy()
    expect(preset.name).toBe("Small Town USA")
    expect(preset.districts).toHaveLength(3)
    expect(preset.groups).toHaveLength(3)
    expect(preset.ps).toHaveLength(9)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/world/presets.test.ts`
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```ts
import type { World } from "./types"

interface Preset extends Partial<World> {
  name: string
}

function createPs(roles: string[], prefix: string, district: string, group: string) {
  return roles.map((role, i) => ({
    id: `${prefix}-${i + 1}`,
    name: ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Quinn", "Avery", "Sage", "Cameron"][i % 10],
    role,
    district,
    group,
    personality: [
      "You are skeptical of authority and question all proposals.",
      "You are optimistic and believe in progress through change.",
      "You are cautious and prefer the status quo.",
      "You are passionate and vocal about your beliefs.",
      "You are pragmatic and focus on practical outcomes.",
    ][i % 5],
    perspective: [
      "You believe economic growth solves most problems.",
      "You believe social equity should be the top priority.",
      "You believe in personal responsibility over government action.",
      "You believe community well-being matters most.",
      "You believe in free markets with reasonable regulation.",
    ][i % 5],
    behavior: [
      "You speak your mind without hesitation.",
      "You listen more than you speak.",
      "You seek common ground in disagreements.",
      "You enjoy debating opposing views.",
      "You follow your group's consensus.",
    ][i % 5],
    stance: "neutral",
    memory: [],
  }))
}

export const presets: Preset[] = [
  {
    name: "Small Town USA",
    districts: [
      { id: "d-1", name: "Northside", description: "Working class residential area" },
      { id: "d-2", name: "Downtown", description: "Business and commercial district" },
      { id: "d-3", name: "Southside", description: "Agricultural outskirts" },
    ],
    groups: [
      { id: "g-1", name: "Small Business Owners", description: "Local shop owners and entrepreneurs" },
      { id: "g-2", name: "Teachers Union", description: "Educators and school staff" },
      { id: "g-3", name: "Farmers Association", description: "Agricultural workers and landowners" },
    ],
    ps: [
      ...createPs(["reactor", "debater", "politician"], "north", "Northside", "Small Business Owners"),
      ...createPs(["analyst", "mediator", "agitator"], "downtown", "Downtown", "Teachers Union"),
      ...createPs(["contrarian", "follower", "expert"], "south", "Southside", "Farmers Association"),
    ],
  },
  {
    name: "Tech Hub City",
    districts: [
      { id: "d-1", name: "Silicon Heights", description: "Tech campus and startups" },
      { id: "d-2", name: "Old Town", description: "Historic residential district" },
      { id: "d-3", name: "The Stacks", description: "High-density apartment zone" },
    ],
    groups: [
      { id: "g-1", name: "Tech Workers", description: "Engineers and developers" },
      { id: "g-2", name: "Housing Advocates", description: "Rent control and affordable housing" },
      { id: "g-3", name: "Environmental Coalition", description: "Climate and sustainability focus" },
    ],
    ps: [
      ...createPs(["influencer", "expert", "reactor"], "silicon", "Silicon Heights", "Tech Workers"),
      ...createPs(["agitator", "mediator", "contrarian"], "old-town", "Old Town", "Housing Advocates"),
      ...createPs(["politician", "analyst", "follower"], "stacks", "The Stacks", "Environmental Coalition"),
    ],
  },
]

export function listPresets(): string[] {
  return presets.map((p) => p.name)
}

export function getPreset(name: string): Preset | undefined {
  const normalized = name.toLowerCase().replace(/\s+/g, "-")
  return presets.find(
    (p) => p.name.toLowerCase().replace(/\s+/g, "-") === normalized,
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/world/presets.test.ts`
Expected: PASS

- [ ] **Step 5: Wire presets into CLI init**

In `src/index.ts`, modify the `init` case to support:
```
spo init small-town
spo init --preset tech-hub myhub
```

Add to `src/index.ts` init command:
```ts
case "init": {
  const name = options.args[0] || "default"
  const preset = getPreset(name)
  if (preset) {
    const world = manager.create(preset.name, preset)
    logger.success(`World "${world.name}" created from preset (id: ${world.id})`)
    logger.info(`${world.ps.length} Ps across ${world.districts.length} districts`)
  } else {
    const world = manager.create(name)
    logger.success(`World "${world.name}" created (id: ${world.id})`)
    logger.info("No Ps yet. Use a preset or wait for --generate.")
  }
  break
}
```

- [ ] **Step 6: Commit**

```bash
git add src/world/presets.ts src/world/generator.ts tests/world/presets.test.ts src/index.ts && git commit -m "feat: add world presets (Small Town USA, Tech Hub City)"
```
