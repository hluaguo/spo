import type { P, Stance } from "../world/types"
import type { P2PMessage } from "../a2a/types"

export async function evolve(
  ps: P[],
  allMessages: P2PMessage[],
  updateP: (p: P, relevantMessages: P2PMessage[], currentStances: Stance[]) => Promise<P>,
): Promise<P[]> {
  return Promise.all(
    ps.map((p) => {
      const relevantMessages = allMessages.filter(
        (m) => m.to === "all" || m.to === p.id || (Array.isArray(m.to) && m.to.includes(p.id)),
      )
      return relevantMessages.length > 0 ? updateP(p, relevantMessages, p.stances) : p
    }),
  )
}
