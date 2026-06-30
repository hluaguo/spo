# US and China (Anihc) World Presets — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two large-scale nation-themed world presets ("SU" and "Anihc") to `src/world/presets.ts`.

**Architecture:** Each preset is an entry in the `presets` array with 5 districts, 5 groups, and a `createPsFn` that maps district-group pairs to Ps using the existing `createPs` helper. The `getPreset` and `listPresets` functions work automatically since they iterate the array.

**Tech Stack:** TypeScript, ESM

## Global Constraints

- Follow existing preset patterns exactly (district/group structure, `createPs` helper usage, `Preset` interface)
- No new dependencies
- Each P id uses a unique prefix per district
- Test coverage for new presets in `tests/world/presets.test.ts`

---

### Task 1: Add US World Preset + Tests

**Files:**
- Modify: `src/world/presets.ts` — add US preset entry to `presets` array
- Modify: `tests/world/presets.test.ts` — add tests for US preset

**Interfaces:**
- Consumes: `createPs(roles, prefix, district, group, count)`, `presets` array, `Preset` interface, `ScaleConfig`
- Produces: Preset named `"SU"` available via `getPreset("su")`

- [ ] **Step 1: Add US preset to presets.ts**

Add before the closing `]` of the `presets` array:

```ts
  {
    name: "SU",
    districts: [
      { id: "d-us-1", name: "Northeast Corridor", description: "DC/NYC/Boston — political, financial & media hub" },
      { id: "d-us-2", name: "Sun Belt", description: "TX/FL/AZ — rapid growth, conservative-leaning" },
      { id: "d-us-3", name: "Rust Belt", description: "OH/MI/PA — manufacturing & labor heartland" },
      { id: "d-us-4", name: "West Coast", description: "CA/WA/OR — tech, entertainment, progressive" },
      { id: "d-us-5", name: "Mountain West", description: "CO/MT/NV — energy, resources, military bases" },
    ],
    groups: [
      { id: "g-us-1", name: "Federal Administration", description: "Government bureaucracy & policy makers" },
      { id: "g-us-2", name: "Corporate & Finance", description: "Wall Street, big business, chambers of commerce" },
      { id: "g-us-3", name: "Labor & Working Class", description: "Unions, manufacturing, service workers" },
      { id: "g-us-4", name: "Media & Academia", description: "Universities, journalism, think tanks" },
      { id: "g-us-5", name: "Defense & Foreign Policy", description: "Pentagon, State Dept, defense contractors" },
    ],
    createPsFn: (scale) => [
      ...createPs(["politician", "analyst", "expert"], "ne", "Northeast Corridor", "Federal Administration", scale.psPerGroup),
      ...createPs(["influencer", "mediator", "expert"], "ne-media", "Northeast Corridor", "Media & Academia", scale.psPerGroup),
      ...createPs(["influencer", "reactor", "analyst"], "sun", "Sun Belt", "Corporate & Finance", scale.psPerGroup),
      ...createPs(["politician", "contrarian", "expert"], "sun-def", "Sun Belt", "Defense & Foreign Policy", scale.psPerGroup),
      ...createPs(["agitator", "follower", "debater"], "rust", "Rust Belt", "Labor & Working Class", scale.psPerGroup),
      ...createPs(["influencer", "expert", "analyst"], "west", "West Coast", "Corporate & Finance", scale.psPerGroup),
      ...createPs(["influencer", "mediator", "analyst"], "west-media", "West Coast", "Media & Academia", scale.psPerGroup),
      ...createPs(["contrarian", "follower", "expert"], "mtn", "Mountain West", "Defense & Foreign Policy", scale.psPerGroup),
      ...createPs(["debater", "reactor", "follower"], "mtn-labor", "Mountain West", "Labor & Working Class", scale.psPerGroup),
    ],
  },
```

- [ ] **Step 2: Run tests to verify no breakage**

```bash
pnpm test -- tests/world/presets.test.ts
```
Expected: existing tests pass.

- [ ] **Step 3: Add US preset tests to presets.test.ts**

Add inside the "World presets" `describe` block:

```ts
  it("returns SU preset with correct structure (medium scale = 27 Ps)", () => {
    const preset = getPreset("su")
    expect(preset).toBeTruthy()
    expect(preset!.name).toBe("SU")
    expect(preset!.districts).toHaveLength(5)
    expect(preset!.groups).toHaveLength(5)
    expect(preset!.ps).toHaveLength(27) // 9 district-group pairs x 3 per group
  })

  it("returns SU preset at large scale (45 Ps)", () => {
    const preset = getPreset("su", "large")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(45) // 9 pairs x 5 per group
  })
```

- [ ] **Step 4: Run tests to verify new tests pass**

```bash
pnpm test -- tests/world/presets.test.ts
```
Expected: all tests pass.

- [ ] **Step 5: Type check**

```bash
npx tsc --noEmit
```
Expected: no errors.

### Task 2: Add Anihc (China) World Preset + Tests

**Files:**
- Modify: `src/world/presets.ts` — add Anihc preset entry to `presets` array
- Modify: `tests/world/presets.test.ts` — add tests for Anihc preset

**Interfaces:**
- Consumes: `createPs(roles, prefix, district, group, count)`, `presets` array, `Preset` interface, `ScaleConfig`
- Produces: Preset named `"Anihc"` available via `getPreset("anihc")`

- [ ] **Step 1: Add Anihc preset to presets.ts**

Add after the US preset, before `]`:

```ts
  {
    name: "Anihc",
    districts: [
      { id: "d-cn-1", name: "Beijing", description: "Political capital — party leadership & central government" },
      { id: "d-cn-2", name: "Shanghai", description: "Financial center — global trade & commercial hub" },
      { id: "d-cn-3", name: "Pearl River Delta", description: "Guangzhou/Shenzhen — manufacturing & tech innovation" },
      { id: "d-cn-4", name: "Inland Provinces", description: "Agriculture, resources, rural population" },
      { id: "d-cn-5", name: "Hong Kong SAR", description: "Special administrative region, financial gateway" },
    ],
    groups: [
      { id: "g-cn-1", name: "Chinese Communist Party", description: "Party leadership, governance, propaganda" },
      { id: "g-cn-2", name: "State-Owned Enterprises", description: "National oil, banking, telecom, infrastructure" },
      { id: "g-cn-3", name: "Tech & Private Sector", description: "Alibaba, Tencent, Huawei, innovation economy" },
      { id: "g-cn-4", name: "Rural & Migrant Workers", description: "Agriculture, factory labor, internal migrants" },
      { id: "g-cn-5", name: "People's Liberation Army", description: "Military, security, foreign influence" },
    ],
    createPsFn: (scale) => [
      ...createPs(["politician", "analyst", "contrarian"], "bj", "Beijing", "Chinese Communist Party", scale.psPerGroup),
      ...createPs(["expert", "follower", "reactor"], "bj-soe", "Beijing", "State-Owned Enterprises", scale.psPerGroup),
      ...createPs(["contrarian", "follower", "expert"], "bj-pla", "Beijing", "People's Liberation Army", scale.psPerGroup),
      ...createPs(["expert", "analyst", "reactor"], "sh", "Shanghai", "State-Owned Enterprises", scale.psPerGroup),
      ...createPs(["influencer", "expert", "analyst"], "sh-tech", "Shanghai", "Tech & Private Sector", scale.psPerGroup),
      ...createPs(["follower", "reactor", "debater"], "sh-rural", "Shanghai", "Rural & Migrant Workers", scale.psPerGroup),
      ...createPs(["influencer", "expert", "analyst"], "prd", "Pearl River Delta", "Tech & Private Sector", scale.psPerGroup),
      ...createPs(["follower", "reactor", "debater"], "prd-rural", "Pearl River Delta", "Rural & Migrant Workers", scale.psPerGroup),
      ...createPs(["follower", "reactor", "debater"], "inland", "Inland Provinces", "Rural & Migrant Workers", scale.psPerGroup),
      ...createPs(["contrarian", "follower", "expert"], "inland-pla", "Inland Provinces", "People's Liberation Army", scale.psPerGroup),
      ...createPs(["politician", "analyst", "influencer"], "hk", "Hong Kong SAR", "Chinese Communist Party", scale.psPerGroup),
      ...createPs(["influencer", "expert", "analyst"], "hk-tech", "Hong Kong SAR", "Tech & Private Sector", scale.psPerGroup),
    ],
  },
```

- [ ] **Step 2: Run tests to verify no breakage**

```bash
pnpm test -- tests/world/presets.test.ts
```
Expected: tests pass.

- [ ] **Step 3: Add Anihc tests to presets.test.ts**

Add after the US tests:

```ts
  it("returns Anihc preset with correct structure (medium scale = 36 Ps)", () => {
    const preset = getPreset("anihc")
    expect(preset).toBeTruthy()
    expect(preset!.name).toBe("Anihc")
    expect(preset!.districts).toHaveLength(5)
    expect(preset!.groups).toHaveLength(5)
    expect(preset!.ps).toHaveLength(36) // 12 district-group pairs x 3 per group
  })

  it("returns Anihc preset at large scale (60 Ps)", () => {
    const preset = getPreset("anihc", "large")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(60) // 12 pairs x 5 per group
  })
```

- [ ] **Step 4: Run all tests**

```bash
pnpm test
```
Expected: all tests pass.

- [ ] **Step 5: Type check**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 6: Preserve knowledge graph**

```bash
npx codebase-memory-mcp index_repository /Users/hugolau/project/toys/spo
```
