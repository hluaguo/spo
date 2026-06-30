import type { RelationshipEdge } from "../simulation/relationship"

export interface District {
  id: string
  name: string
  description: string
}

export interface Group {
  id: string
  name: string
  description: string
}

export interface Event {
  id: string
  type: "user-input" | "discussion" | "report"
  content: string
  timestamp: number
}

export interface Stance {
  topic: string
  position: string
  confidence: number
}

export interface P extends Record<string, unknown> {
  id: string
  name: string
  role: string
  district: string
  group: string
  personality: string
  perspective: string
  behavior: string
  stances: Stance[]
  memory: string[]
  relationshipSummary?: string
}

export function getStanceSummary(stances: Stance[]): string {
  if (stances.length === 0) return "neutral"
  return stances.map((s) => `${s.topic}: ${s.position} (${Math.round(s.confidence * 100)}%)`).join("; ")
}

export interface World {
  id: string
  name: string
  created: number
  districts: District[]
  groups: Group[]
  ps: P[]
  timeline: Event[]
  activeTopics: string[]
  history: string
  relationshipEdges?: RelationshipEdge[]
}
