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
