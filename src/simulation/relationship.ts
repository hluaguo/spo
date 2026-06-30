export interface RelationshipEdge {
  from: string
  to: string
  affinity: -1 | 0 | 1
  history: string[]
}

export class RelationshipGraph {
  private edges = new Map<string, RelationshipEdge>()

  private key(a: string, b: string): string {
    return [a, b].sort().join(":")
  }

  setAffinity(from: string, to: string, affinity: -1 | 0 | 1, reason: string): void {
    const k = this.key(from, to)
    const existing = this.edges.get(k)
    if (existing) {
      existing.affinity = affinity
      existing.history.push(reason)
      if (existing.history.length > 20) existing.history.shift()
    } else {
      this.edges.set(k, { from, to, affinity, history: [reason] })
    }
  }

  getAffinity(from: string, to: string): number {
    return this.edges.get(this.key(from, to))?.affinity ?? 0
  }

  getHistory(from: string, to: string): string[] {
    return this.edges.get(this.key(from, to))?.history ?? []
  }

  findAllies(p: string): string[] {
    const result: string[] = []
    for (const [, edge] of this.edges) {
      if (edge.affinity === 1) {
        if (edge.from === p) result.push(edge.to)
        else if (edge.to === p) result.push(edge.from)
      }
    }
    return result
  }

  findRivals(p: string): string[] {
    const result: string[] = []
    for (const [, edge] of this.edges) {
      if (edge.affinity === -1) {
        if (edge.from === p) result.push(edge.to)
        else if (edge.to === p) result.push(edge.from)
      }
    }
    return result
  }

  summarize(p: string): string {
    const parts: string[] = []
    for (const [, edge] of this.edges) {
      const isFrom = edge.from === p
      const isTo = edge.to === p
      if (!isFrom && !isTo) continue
      const other = isFrom ? edge.to : edge.from
      const label = edge.affinity === 1 ? "ally" : edge.affinity === -1 ? "rival" : "neutral"
      const reasons = edge.history.length > 0 ? ` (${edge.history.slice(-3).join("; ")})` : ""
      parts.push(`${other}: ${label}${reasons}`)
    }
    return parts.length > 0 ? parts.join("\n") : "No established relationships yet."
  }

  toEdges(): RelationshipEdge[] {
    return Array.from(this.edges.values())
  }

  static fromEdges(edges: RelationshipEdge[]): RelationshipGraph {
    const g = new RelationshipGraph()
    for (const e of edges) {
      g.edges.set(g.key(e.from, e.to), e)
    }
    return g
  }
}
