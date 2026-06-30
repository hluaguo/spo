import React from "react"
import { Box, Text } from "ink"
import type { P, World } from "../world/types"
import { StanceBarChart } from "./StanceBarChart"
import { RelationshipGraph } from "../simulation/relationship"

function wrapAndClipText(text: string, maxWidth: number, maxLines: number): string {
  if (!text) return ""
  const words = text.replace(/\n/g, " ").split(/\s+/)
  const lines: string[] = []
  let currentLine = ""

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxWidth) {
      currentLine = currentLine ? currentLine + " " + word : word
    } else {
      lines.push(currentLine)
      currentLine = word
      if (lines.length >= maxLines) {
        break
      }
    }
  }
  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine)
  }

  const totalWordsInLines = lines.join(" ").split(/\s+/).length
  if (totalWordsInLines < words.length && lines.length > 0) {
    const lastIdx = lines.length - 1
    lines[lastIdx] = lines[lastIdx].slice(0, maxWidth - 3) + "..."
  }

  return lines.join("\n")
}

interface DetailPanelProps {
  selectedP: P | null
  world: World
  latestSummary: string | null
  showMode: "chart" | "summary"
  width: number
  isFocused?: boolean
}

export const DetailPanel: React.FC<DetailPanelProps> = ({
  selectedP,
  world,
  latestSummary,
  showMode,
  width,
  isFocused = false,
}) => {
  if (selectedP) {
    const relGraph = world.relationshipEdges
      ? RelationshipGraph.fromEdges(world.relationshipEdges)
      : new RelationshipGraph()

    const allies = relGraph.findAllies(selectedP.id)
    const rivals = relGraph.findRivals(selectedP.id)

    return (
      <Box flexDirection="column" paddingLeft={1} paddingRight={1}>
        <Box flexDirection="row" gap={2} paddingLeft={1} marginBottom={0}>
          <Text bold color="yellow">AGENT CARD: {selectedP.name} ({selectedP.id})</Text>
          <Text color="gray">|</Text>
          <Text bold color="green">Role: {selectedP.role}</Text>
          <Text color="gray">|</Text>
          <Text bold color="magenta">District: {selectedP.district}</Text>
        </Box>

        <Box flexDirection="row" gap={4} marginTop={0}>
          <Box flexDirection="column" width="50%">
            <Text bold color="blue">Attributes & Perspective:</Text>
            <Text wrap="truncate-end"><Text bold color="gray">Personality: </Text>{selectedP.personality}</Text>
            <Text wrap="truncate-end"><Text bold color="gray">Perspective: </Text>{selectedP.perspective}</Text>
            <Text wrap="truncate-end"><Text bold color="gray">Behavior: </Text>{selectedP.behavior}</Text>
            
            <Box marginTop={1}>
              <Text bold color="blue">Relationships:</Text>
            </Box>
            <Text>
              <Text bold color="green">Allies: </Text>
              {allies.length > 0 ? allies.join(", ") : "None"}
            </Text>
            <Text>
              <Text bold color="red">Rivals: </Text>
              {rivals.length > 0 ? rivals.join(", ") : "None"}
            </Text>
          </Box>

          <Box flexDirection="column" width="50%">
            <Text bold color="blue">Stances:</Text>
            {selectedP.stances.length === 0 ? (
              <Text color="dim">No stances defined</Text>
            ) : (
              selectedP.stances.map((s) => (
                <Text key={s.topic}>
                  <Text bold color="cyan">{s.topic}: </Text>
                  {s.position} ({Math.round(s.confidence * 100)}%)
                </Text>
              ))
            )}

            <Box marginTop={1}>
              <Text bold color="blue">Recent Memory:</Text>
            </Box>
            {selectedP.memory.length === 0 ? (
              <Text color="dim">Empty memory</Text>
            ) : (
              selectedP.memory.slice(-3).map((m, idx) => (
                <Text key={idx} color="dim" wrap="truncate-end">
                  • {m}
                </Text>
              ))
            )}
          </Box>
        </Box>
      </Box>
    )
  }

  // No P selected: show either latest round summary or stance bar chart
  if (showMode === "summary" && latestSummary) {
    const displaySummary = wrapAndClipText(latestSummary, width - 6, 6)
    return (
      <Box flexDirection="column" paddingLeft={1} paddingRight={1}>
        <Box paddingLeft={1} marginBottom={0}>
          <Text bold color="green">▲ LATEST ROUND SUMMARY {isFocused ? "[Press Enter to Expand]" : ""}</Text>
        </Box>
        <Box marginTop={0} paddingLeft={1}>
          <Text color="white">
            {displaySummary}
          </Text>
        </Box>
      </Box>
    )
  }

  // Default: Stance distribution chart
  return (
    <Box flexDirection="column">
      <Box paddingLeft={1} marginLeft={1} marginRight={1} marginBottom={0}>
        <Text bold color="cyan">▲ GLOBAL STANCE DISTRIBUTION</Text>
      </Box>
      <Box marginTop={0}>
        <StanceBarChart ps={world.ps} activeTopics={world.activeTopics} />
      </Box>
    </Box>
  )
}
