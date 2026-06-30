import { describe, it, expect } from "vitest"
import { getRoleColor, getStanceDelta } from "../../src/tui/PRoster"
import type { P } from "../../src/world/types"

describe("TUI Helpers", () => {
  describe("getRoleColor", () => {
    it("returns yellow for politicians", () => {
      expect(getRoleColor("Politician")).toBe("yellow")
      expect(getRoleColor("mayor")).toBe("yellow")
    })

    it("returns red for activists", () => {
      expect(getRoleColor("Activist")).toBe("red")
      expect(getRoleColor("advocate")).toBe("red")
    })

    it("returns blue for journalists", () => {
      expect(getRoleColor("Journalist")).toBe("blue")
      expect(getRoleColor("reporter")).toBe("blue")
    })

    it("returns green for residents", () => {
      expect(getRoleColor("Resident")).toBe("green")
      expect(getRoleColor("citizen")).toBe("green")
    })

    it("returns cyan for unknown roles", () => {
      expect(getRoleColor("astronaut")).toBe("cyan")
    })
  })

  describe("getStanceDelta", () => {
    const activeTopics = ["economy"]
    const baseP: P = {
      id: "p-1",
      name: "Alex",
      role: "resident",
      district: "district-1",
      group: "group-1",
      personality: "",
      perspective: "",
      behavior: "",
      stances: [{ topic: "economy", position: "Support tax cuts", confidence: 0.5 }],
      memory: [],
    }

    it("returns unchanged when previousPs is null", () => {
      const delta = getStanceDelta(baseP, null, activeTopics)
      expect(delta.symbol).toBe("–")
      expect(delta.color).toBe("dim")
    })

    it("returns NEW when P is not in previousPs", () => {
      const delta = getStanceDelta(baseP, [], activeTopics)
      expect(delta.symbol).toBe("NEW")
      expect(delta.color).toBe("green")
    })

    it("returns ▲ when stance confidence increases significantly", () => {
      const prevP: P = {
        ...baseP,
        stances: [{ topic: "economy", position: "Support tax cuts", confidence: 0.4 }],
      }
      const delta = getStanceDelta(baseP, [prevP], activeTopics)
      expect(delta.symbol).toBe("▲")
      expect(delta.color).toBe("green")
    })

    it("returns ▼ when stance confidence decreases significantly", () => {
      const prevP: P = {
        ...baseP,
        stances: [{ topic: "economy", position: "Support tax cuts", confidence: 0.6 }],
      }
      const delta = getStanceDelta(baseP, [prevP], activeTopics)
      expect(delta.symbol).toBe("▼")
      expect(delta.color).toBe("red")
    })

    it("returns – when stance confidence remains similar", () => {
      const prevP: P = {
        ...baseP,
        stances: [{ topic: "economy", position: "Support tax cuts", confidence: 0.51 }],
      }
      const delta = getStanceDelta(baseP, [prevP], activeTopics)
      expect(delta.symbol).toBe("–")
    })

    it("returns ▲ when stance position flips", () => {
      const prevP: P = {
        ...baseP,
        stances: [{ topic: "economy", position: "Oppose tax cuts", confidence: 0.5 }],
      }
      const delta = getStanceDelta(baseP, [prevP], activeTopics)
      expect(delta.symbol).toBe("▲")
      expect(delta.color).toBe("yellow")
    })
  })
})
