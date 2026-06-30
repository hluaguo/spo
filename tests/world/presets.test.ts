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
    expect(preset!.name).toBe("Small Town USA")
    expect(preset!.districts).toHaveLength(3)
    expect(preset!.groups).toHaveLength(3)
    expect(preset!.ps).toHaveLength(9)
  })
})
