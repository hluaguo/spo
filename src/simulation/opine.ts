import type { P, Event } from "../world/types"

export interface Opinion {
  pId: string
  content: string
  type: "opinion" | "rebuttal" | "proposal" | "challenge" | "support" | "question"
}

type OpinionGenerator = (p: P, event: Event, contextMessages: string[], topics: string[]) => Promise<Opinion>

export async function opine(
  ps: P[],
  event: Event,
  generateOpinion: OpinionGenerator,
  contextMessages: string[] = [],
): Promise<Opinion[]> {
  return Promise.all(ps.map((p) => generateOpinion(p, event, contextMessages, p.stances.map((s) => s.topic))))
}
