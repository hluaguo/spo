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
  it("lists available presets", () => {
    const presets = listPresets()
    expect(presets.length).toBeGreaterThan(0)
  })

  it("returns preset with correct structure and default scale (medium = 9 Ps)", () => {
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
})
