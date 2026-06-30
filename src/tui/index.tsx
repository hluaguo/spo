import React, { useState } from "react"
import { Box, Text, useInput, useApp, render } from "ink"
import { App } from "./App"
import { WorldManager } from "../world/manager"

interface WorldSelectorProps {
  manager: WorldManager
  onSelect: (id: string) => void
  onExit: () => void
}

const WorldSelector: React.FC<WorldSelectorProps> = ({ manager, onSelect, onExit }) => {
  const [worlds] = useState(() => manager.list())
  const [selectedIndex, setSelectedIndex] = useState(0)

  useInput((input, key) => {
    if (key.upArrow) {
      setSelectedIndex((prev) => Math.max(0, prev - 1))
    } else if (key.downArrow) {
      setSelectedIndex((prev) => Math.min(worlds.length - 1, prev + 1))
    } else if (key.return) {
      const selected = worlds[selectedIndex]
      if (selected) {
        onSelect(selected.id)
      }
    } else if (input === "q" || (key.ctrl && input === "c")) {
      onExit()
    }
  })

  if (worlds.length === 0) {
    return (
      <Box flexDirection="column" padding={2} borderStyle="round" borderColor="red" width={80}>
        <Text bold color="red">NO WORLDS FOUND</Text>
        <Box marginTop={1}>
          <Text color="white">Please initialize a world first. Run:</Text>
        </Box>
        <Box marginTop={1}>
          <Text bold color="yellow">{"spo init <name>"}</Text>
        </Box>
        <Box marginTop={1}>
          <Text color="gray">Press 'q' or Ctrl+C to quit.</Text>
        </Box>
      </Box>
    )
  }

  return (
    <Box flexDirection="column" padding={2} borderStyle="round" borderColor="cyan" width={80}>
      <Box marginBottom={1}>
        <Text bold color="cyan">▲ SELECT WORLD TO LAUNCH</Text>
      </Box>
      <Box flexDirection="column" marginY={1}>
        {worlds.map((w, idx) => {
          const isSelected = idx === selectedIndex
          const marker = isSelected ? "▶ " : "  "
          const dateStr = new Date(w.created).toLocaleDateString()
          return (
            <Box key={w.id} flexDirection="row" gap={1}>
              <Text color={isSelected ? "cyan" : "white"}>{marker}</Text>
              <Box width={15}>
                <Text bold={isSelected} color={isSelected ? "cyan" : "white"} wrap="truncate-end">
                  {w.name}
                </Text>
              </Box>
              <Text color="gray">({w.id})</Text>
              <Text color="dim">|</Text>
              <Text color="yellow">{w.pCount} Ps</Text>
              <Text color="dim">|</Text>
              <Text color="gray">created {dateStr}</Text>
            </Box>
          )
        })}
      </Box>
      <Box marginTop={1} justifyContent="center">
        <Text color="cyan">[ Up/Down: Navigate | Enter: Select | q: Quit ]</Text>
      </Box>
    </Box>
  )
}

interface TUIRootProps {
  initialWorldId: string | null
  cliEvent: string | null
  manager: WorldManager
}

const TUIRoot: React.FC<TUIRootProps> = ({ initialWorldId, cliEvent, manager }) => {
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(initialWorldId)
  const { exit } = useApp()

  if (!selectedWorldId) {
    return (
      <Box padding={1}>
        <WorldSelector
          manager={manager}
          onSelect={(id) => setSelectedWorldId(id)}
          onExit={() => exit()}
        />
      </Box>
    )
  }

  const world = manager.load(selectedWorldId)
  if (!world) {
    return (
      <Box flexDirection="column" padding={2}>
        <Text color="red">Error: World "{selectedWorldId}" not found.</Text>
      </Box>
    )
  }

  return <App initialWorld={world} cliEvent={cliEvent} manager={manager} />
}

export async function startTUI(worldId: string | null, cliEvent: string | null): Promise<void> {
  const manager = new WorldManager()
  const { waitUntilExit } = render(
    <TUIRoot initialWorldId={worldId} cliEvent={cliEvent} manager={manager} />
  )
  await waitUntilExit()
}
