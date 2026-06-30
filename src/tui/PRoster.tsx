import React from "react"
import { Box, Text } from "ink"
import type { P, Stance } from "../world/types"

interface PRosterProps {
  ps: P[] // Already filtered by search query
  previousPs: P[] | null
  selectedIndex: number
  activeTopics: string[]
  isFocused: boolean
  visibleHeight?: number
}

// Map roles to colors for visual distinction
export function getRoleColor(role: string): string {
  const r = role.toLowerCase()
  if (r.includes("politician") || r.includes("mayor") || r.includes("official")) return "yellow"
  if (r.includes("activist") || r.includes("campaigner") || r.includes("advocate")) return "red"
  if (r.includes("journalist") || r.includes("reporter") || r.includes("writer")) return "blue"
  if (r.includes("business") || r.includes("owner") || r.includes("merchant")) return "magenta"
  if (r.includes("resident") || r.includes("citizen") || r.includes("resident")) return "green"
  return "cyan"
}

export function getStanceDelta(
  p: P,
  previousPs: P[] | null,
  activeTopics: string[]
): { symbol: string; color: string } {
  if (!previousPs) return { symbol: "–", color: "dim" }
  const prevP = previousPs.find((old) => old.id === p.id)
  if (!prevP) return { symbol: "NEW", color: "green" }

  const topic = activeTopics[0]
  if (!topic) return { symbol: "–", color: "dim" }

  const currentStance = p.stances.find((s) => s.topic === topic)
  const prevStance = prevP.stances.find((s) => s.topic === topic)

  if (!currentStance && !prevStance) return { symbol: "–", color: "dim" }
  if (currentStance && !prevStance) return { symbol: "NEW", color: "green" }
  if (!currentStance && prevStance) return { symbol: "▼", color: "red" } // stance dropped

  // Both exist
  if (currentStance!.position !== prevStance!.position) {
    // Stance flipped
    return { symbol: "▲", color: "yellow" }
  }

  // Same position, compare confidence
  const diff = currentStance!.confidence - prevStance!.confidence
  if (diff > 0.05) {
    return { symbol: "▲", color: "green" }
  } else if (diff < -0.05) {
    return { symbol: "▼", color: "red" }
  }

  return { symbol: "–", color: "dim" }
}

export const PRoster: React.FC<PRosterProps> = ({
  ps,
  previousPs,
  selectedIndex,
  activeTopics,
  isFocused,
  visibleHeight = 12,
}) => {
  // Scroll window logic
  let startIndex = 0
  if (selectedIndex >= visibleHeight) {
    startIndex = selectedIndex - visibleHeight + 1
  }

  const visiblePs = ps.slice(startIndex, startIndex + visibleHeight)

  return (
    <Box flexDirection="column" height="100%">
      {ps.length === 0 ? (
        <Box padding={1}>
          <Text color="dim">No agents found</Text>
        </Box>
      ) : (
        visiblePs.map((p, idx) => {
          const globalIdx = startIndex + idx
          const isSelected = globalIdx === selectedIndex
          const roleColor = getRoleColor(p.role)
          const delta = getStanceDelta(p, previousPs, activeTopics)

          const borderStyle = isSelected
            ? isFocused
              ? { color: "cyan", prefix: "▶ " }
              : { color: "white", prefix: "▷ " }
            : { color: "dim", prefix: "  " }

          return (
            <Box key={p.id} flexDirection="row" gap={1}>
              <Text color={borderStyle.color}>{borderStyle.prefix}</Text>
              <Box width={12}>
                <Text color={roleColor} bold={isSelected} wrap="truncate-end">
                  {p.name}
                </Text>
              </Box>
              <Box width={10}>
                <Text color="dim" wrap="truncate-end">
                  ({p.role})
                </Text>
              </Box>
              <Box width={8}>
                <Text color="gray" wrap="truncate-end">
                  {p.district}
                </Text>
              </Box>
              <Box>
                <Text color={delta.color} bold={delta.symbol !== "–"}>
                  {delta.symbol}
                </Text>
              </Box>
            </Box>
          )
        })
      )}
      {ps.length > visibleHeight && (
        <Box marginTop={0} justifyContent="center">
          <Text color="dim">
            [↑/↓ Scroll | {selectedIndex + 1}/{ps.length}]
          </Text>
        </Box>
      )}
    </Box>
  )
}
