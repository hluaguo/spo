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
}
