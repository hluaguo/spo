import React from "react"
import { Box, Text } from "ink"
import type { P, Stance } from "../world/types"

interface StanceBarChartProps {
  ps: P[]
  activeTopics: string[]
}

export const StanceBarChart: React.FC<StanceBarChartProps> = ({ ps, activeTopics }) => {
  if (activeTopics.length === 0) {
    return (
      <Box padding={1}>
        <Text color="dim">No active topics or stance data available.</Text>
      </Box>
    )
  }

  // Define a set of colors for positions
  const colors = ["green", "red", "yellow", "cyan", "magenta", "blue"]

  return (
    <Box flexDirection="column" gap={0} paddingLeft={1} paddingRight={1}>
      {activeTopics.map((topic) => {
        // Collect positions for this topic
        const positionCounts: Record<string, number> = {}
        let totalStances = 0

        for (const p of ps) {
          const stance = p.stances.find((s) => s.topic === topic)
          if (stance) {
            const pos = stance.position || "Neutral"
            positionCounts[pos] = (positionCounts[pos] || 0) + 1
            totalStances++
          }
        }

        if (totalStances === 0) {
          return (
            <Box key={topic} flexDirection="row" gap={2} marginBottom={1}>
              <Text bold color="yellow">{topic}:</Text>
              <Text color="dim">No stance data from agents</Text>
            </Box>
          )
        }

        const positions = Object.entries(positionCounts).map(([position, count]) => {
          const percentage = count / totalStances
          return { position, count, percentage }
        })

        // Sort by count descending
        positions.sort((a, b) => b.count - a.count)

        return (
          <Box key={topic} flexDirection="row" gap={2} flexWrap="wrap">
            <Box width={16}>
              <Text bold color="cyan" wrap="truncate-end">{topic}:</Text>
            </Box>
            <Box flexDirection="row" gap={2} flexWrap="wrap">
              {positions.map((pos, idx) => {
                const color = colors[idx % colors.length]
                const barWidth = Math.max(1, Math.round(pos.percentage * 10))
                const bar = "█".repeat(barWidth)
                const percentageText = `${Math.round(pos.percentage * 100)}%`
                return (
                  <Box key={pos.position} flexDirection="row" gap={1}>
                    <Text color={color}>{bar}</Text>
                    <Text color="white">{pos.position}</Text>
                    <Text color="dim">({percentageText})</Text>
                  </Box>
                )
              })}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
