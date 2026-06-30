import { describe, it, expect } from "vitest"
import { getPreset, listPresets, getScale, SCALES } from "../../src/world/presets"

describe("SCALES", () => {
  it("has small/medium/large with increasing psPerGroup", () => {
    expect(SCALES.small.psPerGroup).toBe(1)
    expect(SCALES.medium.psPerGroup).toBe(3)
    expect(SCALES.large.psPerGroup).toBe(5)
  })
})

describe("getScale", () => {
  it("returns medium for undefined", () => {
    expect(getScale(undefined).psPerGroup).toBe(3)
  })
  it("returns the requested scale", () => {
    expect(getScale("large").psPerGroup).toBe(5)
  })
  it("defaults to medium for unknown scale", () => {
    expect(getScale("xl" as any).psPerGroup).toBe(3)
  })
})

describe("World presets", () => {
  it("lists 4 available presets", () => {
    const presets = listPresets()
    expect(presets).toHaveLength(4)
    expect(presets).toContain("Small Town USA")
    expect(presets).toContain("Tech Hub City")
    expect(presets).toContain("SU")
    expect(presets).toContain("Anihc")
  })

  it("returns Small Town USA preset with correct structure (medium = 9 Ps)", () => {
    const preset = getPreset("small-town")
    expect(preset).toBeTruthy()
    expect(preset!.name).toBe("Small Town USA")
    expect(preset!.districts).toHaveLength(3)
    expect(preset!.groups).toHaveLength(3)
    expect(preset!.ps).toHaveLength(9)
  })

  it("returns preset with small scale (3 Ps)", () => {
    const preset = getPreset("small-town", "small")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(3)
  })

  it("returns preset with large scale (15 Ps)", () => {
    const preset = getPreset("small-town", "large")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(15)
  })

  it("returns SU preset with correct structure (medium = 50 Ps)", () => {
    const preset = getPreset("su")
    expect(preset).toBeTruthy()
    expect(preset!.name).toBe("SU")
    expect(preset!.districts).toHaveLength(5)
    expect(preset!.groups).toHaveLength(5)
    expect(preset!.ps).toHaveLength(50)
  })

  it("returns SU preset with large scale (70 Ps)", () => {
    const preset = getPreset("su", "large")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(70)
  })

  it("returns SU preset with small scale (30 Ps)", () => {
    const preset = getPreset("su", "small")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(30)
  })

  it("returns Anihc preset with correct structure (medium = 50 Ps)", () => {
    const preset = getPreset("anihc")
    expect(preset).toBeTruthy()
    expect(preset!.name).toBe("Anihc")
    expect(preset!.districts).toHaveLength(5)
    expect(preset!.groups).toHaveLength(5)
    expect(preset!.ps).toHaveLength(50)
  })

  it("returns Anihc preset with large scale (70 Ps)", () => {
    const preset = getPreset("anihc", "large")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(70)
  })

  it("returns Anihc preset with small scale (30 Ps)", () => {
    const preset = getPreset("anihc", "small")
    expect(preset).toBeTruthy()
    expect(preset!.ps).toHaveLength(30)
  })

  it("SU and Anihc presets have unique IDs across all Ps", () => {
    const su = getPreset("su", "large")!
    const anihc = getPreset("anihc", "large")!
    const suIds = su.ps.map((p) => p.id)
    const anihcIds = anihc.ps.map((p) => p.id)
    const allIds = [...suIds, ...anihcIds]
    expect(new Set(allIds).size).toBe(allIds.length)
  })
})
