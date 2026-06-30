import { describe, expect, it } from "vitest"
import { RelationshipGraph } from "../../src/simulation/relationship"

describe("RelationshipGraph", () => {
  it("tracks affinity between Ps", () => {
    const g = new RelationshipGraph()
    g.setAffinity("p1", "p2", 1, "agreed on economy")
    expect(g.getAffinity("p1", "p2")).toBe(1)
    expect(g.getAffinity("p2", "p1")).toBe(1)
  })

  it("finds allies and rivals", () => {
    const g = new RelationshipGraph()
    g.setAffinity("p1", "p2", 1, "agreed")
    g.setAffinity("p1", "p3", -1, "disagreed")
    expect(g.findAllies("p1")).toContain("p2")
    expect(g.findRivals("p1")).toContain("p3")
  })

  it("summarizes relationships", () => {
    const g = new RelationshipGraph()
    g.setAffinity("p1", "p2", 1, "agreed on housing")
    g.setAffinity("p1", "p3", -1, "disagreed on taxes")
    const s = g.summarize("p1")
    expect(s).toContain("ally")
    expect(s).toContain("rival")
  })

  it("serializes and restores from edges", () => {
    const g = new RelationshipGraph()
    g.setAffinity("p1", "p2", 1, "agreed")
    const edges = g.toEdges()
    const g2 = RelationshipGraph.fromEdges(edges)
    expect(g2.getAffinity("p1", "p2")).toBe(1)
  })
})
