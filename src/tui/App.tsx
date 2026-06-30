import React, { useState, useEffect } from "react"
import { Box, Text, useInput, useApp, useStdout } from "ink"
import termSize from "term-size"
import type { World, P } from "../world/types"
import type { RoundResult } from "../simulation/loop"
import { WorldManager } from "../world/manager"
import { SimulationEngine } from "./SimulationEngine"
import { PRoster } from "./PRoster"
import { EventFeed, type FeedItem } from "./EventFeed"
import { DetailPanel } from "./DetailPanel"

function getDisplayText(text: string, mode: "search" | "event"): string {
  if (mode === "event" && (text.includes("\n") || text.length > 60)) {
    const lines = text.split("\n").filter((line) => line.trim().length > 0)
    const lineCount = lines.length || 1
    return `[Pasted ${lineCount} line(s) (${text.length} characters)]`
  }
  return text
}

interface AppProps {
  initialWorld: World
  cliEvent: string | null
  manager: WorldManager
}

export const App: React.FC<AppProps> = ({ initialWorld, cliEvent, manager }) => {
  const { exit } = useApp()
  const { stdout } = useStdout()
  const [terminalSize, setTerminalSize] = useState(() => termSize())

  useEffect(() => {
    if (!stdout) return
    const handleResize = () => {
      setTerminalSize(termSize())
    }
    stdout.on("resize", handleResize)
    return () => {
      stdout.off("resize", handleResize)
    }
  }, [stdout])
  const [world, setWorld] = useState<World>(initialWorld)
  const [previousPs, setPreviousPs] = useState<P[] | null>(null)
  const [roundResults, setRoundResults] = useState<RoundResult[]>(() => manager.loadResults(initialWorld.id) as RoundResult[])
  
  // Navigation & selection
  const [focusPane, setFocusPane] = useState<"left" | "right" | "bottom">("left")
  const [selectedIndex, setSelectedIndex] = useState<number>(0)
  const [feedIndex, setFeedIndex] = useState<number>(() => {
    const results = manager.loadResults(initialWorld.id)
    let totalLen = 0
    for (const r of results) {
      totalLen += 1 + (r.opinions?.length || 0) + (r.messages?.length || 0)
    }
    return Math.max(0, totalLen - 1)
  })
  const [selectedPId, setSelectedPId] = useState<string | null>(null)
  
  // Visual modes
  const [showMode, setShowMode] = useState<"chart" | "summary">("chart")
  
  // Interactive inputs
  const [inputMode, setInputMode] = useState<"none" | "search" | "event" | "weeks">("none")
  const [inputText, setInputText] = useState<string>("")
  const [statusMessage, setStatusMessage] = useState<string>("")
  const [isSimulating, setIsSimulating] = useState<boolean>(false)
  const [activeModalItem, setActiveModalItem] = useState<FeedItem | null>(null)
  const [checkpointsList, setCheckpointsList] = useState<{ round: number; topic: string; created: number }[]>([])
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number>(0)

  useEffect(() => {
    try {
      const checkpoints = manager.listCheckpoints(initialWorld.id)
      const hasWeek0 = checkpoints.some((c) => c.round === 0)
      if (!hasWeek0) {
        manager.saveCheckpoint(initialWorld, 0)
      }
    } catch (e) {
      // Ignore
    }
  }, [])

  const width = terminalSize.columns
  const height = terminalSize.rows

  // Budget dimensions
  const leftWidth = Math.max(40, Math.floor(width * 0.45))
  const rightWidth = Math.max(30, width - leftWidth - 4)

  const headerHeight = 4
  const bottomHeight = 11
  const footerHeight = statusMessage ? 4 : 3
  const paddingHeight = 2
  const middleHeight = Math.max(8, height - headerHeight - bottomHeight - footerHeight - paddingHeight)
  const rosterVisibleHeight = middleHeight - 2
  const feedVisibleHeight = middleHeight - 2

  const visibleWeeksHeight = middleHeight - 6
  let startWeekIdx = 0
  if (selectedWeekIndex >= visibleWeeksHeight) {
    startWeekIdx = selectedWeekIndex - visibleWeeksHeight + 1
  }
  startWeekIdx = Math.max(0, Math.min(startWeekIdx, checkpointsList.length - visibleWeeksHeight))
  const visibleWeeks = checkpointsList.slice(startWeekIdx, startWeekIdx + visibleWeeksHeight)

  const engine = new SimulationEngine(manager)

  // Filtered agent list based on search
  const filteredPs = world.ps.filter((p) => {
    if (!inputText || inputMode !== "search") return true
    const q = inputText.toLowerCase()
    return (
      p.name.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q)
    )
  })

  // Total items in the event feed
  const getFeedItems = (): FeedItem[] => {
    const feedItems: FeedItem[] = []
    for (const r of roundResults) {
      feedItems.push({
        key: `round-${r.round}`,
        type: "round-header",
        round: r.round,
        color: "gray",
        text: `── Round ${r.round} ──`,
      })

      for (const o of r.opinions) {
        feedItems.push({
          key: `op-${r.round}-${o.pId}-opinion-${o.content.slice(0, 10)}`,
          type: "opinion",
          round: r.round,
          color: "cyan",
          text: `[${o.pId}] (opinion): ${o.content}`,
          from: o.pId,
          msgType: "opinion",
          content: o.content,
        })
      }

      for (const m of r.messages) {
        const toText = Array.isArray(m.to) ? m.to.join(", ") : m.to
        let color = "white"
        if (m.type === "rebuttal" || m.type === "challenge") color = "red"
        else if (m.type === "support") color = "green"
        else if (m.type === "proposal") color = "yellow"
        else if (m.type === "question") color = "magenta"
        else if (m.type === "opinion") color = "cyan"

        feedItems.push({
          key: `msg-${r.round}-${m.id}`,
          type: "message",
          round: r.round,
          color,
          text: `[${m.from} ➔ ${toText}] (${m.type}): ${m.content}`,
          from: m.from,
          to: toText,
          msgType: m.type,
          content: m.content,
        })
      }
    }
    return feedItems
  }

  const getFeedLength = () => getFeedItems().length

  const handleRunRound = async (eventText: string) => {
    setIsSimulating(true)
    setStatusMessage("Simulating next round...")
    try {
      const result = await engine.runOneRound(world.id, eventText)
      const updatedWorld = manager.load(world.id)
      if (updatedWorld) {
        manager.saveCheckpoint(updatedWorld, result.round)
        setPreviousPs(world.ps)
        setWorld(updatedWorld)
        setRoundResults((prev) => {
          const next = [...prev, result]
          manager.saveResults(world.id, next)
          // Auto-scroll feed to bottom
          let totalLen = 0
          for (const r of next) {
            totalLen += 1 + r.opinions.length + r.messages.length
          }
          setFeedIndex(Math.max(0, totalLen - 1))
          return next
        })
        setShowMode("summary")
        setStatusMessage(`Round ${result.round} simulation finished! (Checkpoint saved)`)
      }
    } catch (err: any) {
      setStatusMessage(`Error: ${err?.message || String(err)}`)
    } finally {
      setIsSimulating(false)
    }
  }

  const handleSave = () => {
    try {
      manager.save(world)
      setStatusMessage("World checkpoint saved successfully!")
    } catch (err: any) {
      setStatusMessage(`Save error: ${err?.message || String(err)}`)
    }
  }

  const handleQuit = () => {
    handleSave()
    exit()
  }

  useInput((input, key) => {
    // If we are simulating, block inputs
    if (isSimulating) return

    // If modal is active, any key closes it
    if (activeModalItem) {
      if (key.escape || key.return || input === " ") {
        setActiveModalItem(null)
        setStatusMessage("Closed message details.")
      }
      return
    }

    // If weeks mode is active, handle navigation and loading
    if (inputMode === "weeks") {
      const list = checkpointsList
      if (key.escape) {
        setInputMode("none")
        setStatusMessage("Weeks list closed.")
      } else if (key.upArrow) {
        setSelectedWeekIndex((prev) => Math.max(0, prev - 1))
      } else if (key.downArrow) {
        setSelectedWeekIndex((prev) => Math.min(list.length - 1, prev + 1))
      } else if (key.return) {
        const item = list[selectedWeekIndex]
        if (item) {
          const loadedWorld = manager.loadCheckpoint(world.id, item.round)
          if (loadedWorld) {
            setPreviousPs(null)
            setWorld(loadedWorld)
            setRoundResults((prev) => {
              const next = prev.slice(0, item.round)
              manager.saveResults(world.id, next)
              return next
            })
            setSelectedIndex(0)
            setFeedIndex(() => {
              const next = roundResults.slice(0, item.round)
              let totalLen = 0
              for (const r of next) {
                totalLen += 1 + (r.opinions?.length || 0) + (r.messages?.length || 0)
              }
              return Math.max(0, totalLen - 1)
            })
            setSelectedPId(null)
            setInputMode("none")
            setStatusMessage(`Successfully loaded Week ${item.round} checkpoint!`)
          } else {
            setStatusMessage(`Error: Could not load checkpoint for Week ${item.round}.`)
          }
        }
      }
      return
    }

    // Input mode handling
    if (inputMode !== "none") {
      if (key.return) {
        const text = inputText
        setInputText("")
        setInputMode("none")
        if (inputMode === "search") {
          setSelectedIndex(0)
        } else if (inputMode === "event") {
          const eventVal = text.trim()
          if (eventVal) {
            handleRunRound(eventVal)
          } else {
            setStatusMessage("Simulation cancelled: Empty event topic.")
          }
        }
      } else if (key.escape) {
        setInputText("")
        setInputMode("none")
        setStatusMessage("Input cancelled.")
      } else if (key.backspace) {
        setInputText((prev) => prev.slice(0, -1))
      } else if (input && !key.ctrl && !key.meta) {
        setInputText((prev) => prev + input)
      }
      return
    }

    // Normal navigation & controls
    if (key.escape) {
      setSelectedPId(null)
      setInputText("")
      setStatusMessage("Deselected agent / cleared search.")
      return
    }

    if (key.leftArrow) {
      setFocusPane("left")
      return
    }
    if (key.rightArrow) {
      setFocusPane("right")
      return
    }
    if (key.tab) {
      setFocusPane((prev) => {
        if (prev === "left") return "right"
        if (prev === "right") {
          if (selectedPId || latestSummary) return "bottom"
          return "left"
        }
        return "left"
      })
      return
    }

    if (key.upArrow) {
      if (focusPane === "left") {
        setSelectedIndex((prev) => Math.max(0, prev - 1))
      } else {
        setFeedIndex((prev) => Math.max(0, prev - 1))
      }
      return
    }

    if (key.downArrow) {
      if (focusPane === "left") {
        setSelectedIndex((prev) => Math.min(filteredPs.length - 1, prev + 1))
      } else {
        setFeedIndex((prev) => Math.max(0, Math.min(getFeedLength() - 1, prev + 1)))
      }
      return
    }

    if (key.return) {
      if (focusPane === "left" && filteredPs[selectedIndex]) {
        setSelectedPId(filteredPs[selectedIndex].id)
        setStatusMessage(`Selected agent: ${filteredPs[selectedIndex].name}`)
      } else if (focusPane === "right") {
        const items = getFeedItems()
        const selectedFeedItem = items[feedIndex]
        if (selectedFeedItem && selectedFeedItem.type !== "round-header") {
          setActiveModalItem(selectedFeedItem)
          setStatusMessage("Viewing message details. Press ESC / ENTER to close.")
        }
      } else if (focusPane === "bottom" && showMode === "summary" && latestSummary) {
        const summaryItem: FeedItem = {
          key: "latest-summary",
          type: "message",
          round: roundResults.length,
          color: "green",
          text: "Round Summary",
          from: "Reporter",
          msgType: "report",
          content: latestSummary,
        }
        setActiveModalItem(summaryItem)
        setStatusMessage("Viewing full round summary. Press ESC / ENTER to close.")
      }
      return
    }

    // Command shortcuts
    if (input === "/") {
      setInputText("")
      setInputMode("search")
      setStatusMessage("Search mode active. Type query...")
      return
    }

    if (input === "e") {
      setInputText("")
      setInputMode("event")
      setStatusMessage("Set new topic active. Enter topic prompt:")
      return
    }

    if (input === "r") {
      const activeTopic = world.activeTopics[0] || cliEvent || ""
      if (!activeTopic) {
        setInputText("")
        setInputMode("event")
        setStatusMessage("No active topic. Please enter event topic:")
      } else {
        handleRunRound(activeTopic)
      }
      return
    }

    if (input === "s") {
      handleSave()
      return
    }

    if (input === "q" || (key.ctrl && input === "c")) {
      handleQuit()
      return
    }

    if (input === "c") {
      setSelectedPId(null)
      setShowMode("chart")
      setStatusMessage("Showing global stance chart.")
      return
    }

    if (input === "m") {
      setSelectedPId(null)
      setShowMode("summary")
      setStatusMessage("Showing latest round summary.")
      return
    }

    if (input === "w") {
      try {
        const list = manager.listCheckpoints(world.id)
        if (list.length === 0) {
          setStatusMessage("No weeks history found.")
        } else {
          setCheckpointsList(list)
          setSelectedWeekIndex(list.length - 1)
          setInputMode("weeks")
          setStatusMessage("Weeks list opened. Select a week to load.")
        }
      } catch (err: any) {
        setStatusMessage(`Error listing history: ${err?.message || String(err)}`)
      }
      return
    }
  })

  // Selected agent details
  const selectedP = selectedPId ? world.ps.find((p) => p.id === selectedPId) || null : null

  // Latest round summary content
  const latestSummary = roundResults.length > 0 ? roundResults[roundResults.length - 1].summary : null

  return (
    <Box flexDirection="column" width={width} height={height} padding={1}>
      {/* Header Panel */}
      <Box borderStyle="round" borderColor="cyan" paddingLeft={1} flexDirection="column">
        <Box flexDirection="row" gap={2}>
          <Text bold color="cyan">SPO SIMULATION TUI</Text>
          <Text color="gray">|</Text>
          <Text bold color="white">World: {world.name} ({world.id})</Text>
          <Text color="gray">|</Text>
          <Text bold color="yellow">Rounds: {roundResults.length}</Text>
        </Box>
        <Box marginTop={0}>
          <Text bold color="gray">Active Topic: </Text>
          <Text color="white" wrap="truncate-end">
            {getDisplayText(world.activeTopics[0] || cliEvent || "", "event") || "None. Press 'e' or 'r' to start."}
          </Text>
        </Box>
      </Box>

      {/* Main split pane or details takeover or weeks list takeover */}
      {activeModalItem ? (
        <Box
          height={middleHeight}
          borderStyle="round"
          borderColor="yellow"
          flexDirection="column"
          paddingLeft={2}
          paddingRight={2}
        >
          <Box flexDirection="row" gap={2} marginBottom={1}>
            <Text bold color="yellow">FULL MESSAGE DETAILS (Round {activeModalItem.round})</Text>
          </Box>
          <Text><Text bold color="gray">From: </Text>{activeModalItem.from}</Text>
          {activeModalItem.to && (
            <Text><Text bold color="gray">To: </Text>{activeModalItem.to}</Text>
          )}
          <Text><Text bold color="gray">Type: </Text>{activeModalItem.msgType}</Text>
          <Box marginTop={1} height={middleHeight - 9}>
            <Text color="white" wrap="wrap">
              {activeModalItem.content}
            </Text>
          </Box>
          <Box marginTop={0} justifyContent="center">
            <Text color="yellow">[ Press ESC / ENTER to close ]</Text>
          </Box>
        </Box>
      ) : inputMode === "weeks" ? (
        <Box
          height={middleHeight}
          borderStyle="round"
          borderColor="yellow"
          flexDirection="column"
          paddingLeft={2}
          paddingRight={2}
        >
          <Box flexDirection="row" gap={2} marginBottom={1}>
            <Text bold color="yellow">SIMULATION HISTORY TIMELINE (WEEKS)</Text>
          </Box>
          <Box flexDirection="column" height={middleHeight - 6}>
            {visibleWeeks.map((item, idx) => {
              const globalIdx = startWeekIdx + idx
              const isSelected = globalIdx === selectedWeekIndex
              const isCurrent = item.round === roundResults.length
              const marker = isSelected ? "▶ " : "  "
              const currentText = isCurrent ? " (Current)" : ""
              return (
                <Box key={item.round} flexDirection="row" gap={1}>
                  <Text color={isSelected ? "yellow" : "white"}>{marker}</Text>
                  <Box width={10}>
                    <Text bold={isSelected} color={isSelected ? "yellow" : "white"}>
                      Week {item.round}
                    </Text>
                  </Box>
                  <Box flexGrow={1}>
                    <Text color={isSelected ? "yellow" : "gray"} wrap="truncate-end">
                      {item.topic}
                    </Text>
                  </Box>
                  <Text color="dim">{currentText}</Text>
                </Box>
              )
            })}
          </Box>
          <Box marginTop={1} justifyContent="center">
            <Text color="yellow">[ Up/Down: Scroll | Enter: Load Checkpoint | Esc: Close ]</Text>
          </Box>
        </Box>
      ) : (
        <Box flexDirection="row" height={middleHeight}>
          {/* Left Pane (PRoster) */}
          <Box
            width={leftWidth}
            borderStyle="round"
            borderColor={focusPane === "left" ? "green" : "gray"}
            flexDirection="column"
            paddingLeft={1}
          >
            <Text bold color={focusPane === "left" ? "green" : "white"}>
              AGENTS ROSTER {inputMode === "search" ? `(filtering: ${inputText})` : ""}
            </Text>
            <Box marginTop={1}>
              <PRoster
                ps={filteredPs}
                previousPs={previousPs}
                selectedIndex={selectedIndex}
                activeTopics={world.activeTopics.length > 0 ? world.activeTopics : [cliEvent || ""]}
                isFocused={focusPane === "left"}
                visibleHeight={rosterVisibleHeight}
              />
            </Box>
          </Box>

          {/* Right Pane (EventFeed) */}
          <Box
            width={rightWidth}
            borderStyle="round"
            borderColor={focusPane === "right" ? "green" : "gray"}
            flexDirection="column"
            paddingLeft={1}
          >
            <Text bold color={focusPane === "right" ? "green" : "white"}>
              EVENT FEED & DEBATE LOG
            </Text>
            <Box marginTop={1}>
              <EventFeed
                feedItems={getFeedItems()}
                selectedIndex={feedIndex}
                isFocused={focusPane === "right"}
                visibleHeight={feedVisibleHeight}
              />
            </Box>
          </Box>
        </Box>
      )}

      {/* Bottom Detail Panel */}
      <Box
        borderStyle="round"
        borderColor={focusPane === "bottom" ? "green" : "gray"}
        height={bottomHeight}
        flexDirection="column"
      >
        <DetailPanel
          selectedP={selectedP}
          world={world}
          latestSummary={latestSummary}
          showMode={showMode}
          width={width}
          isFocused={focusPane === "bottom"}
        />
      </Box>

      {/* Interactive Input Prompt Bar */}
      {(inputMode === "search" || inputMode === "event") && (
        <Box borderStyle="single" borderColor="yellow" paddingLeft={1}>
          <Text bold color="yellow">
            {inputMode === "search" ? "Search Agents: " : "Enter Event Prompt: "}
          </Text>
          <Text color="white">{getDisplayText(inputText, inputMode)}</Text>
          <Text color="yellow">█</Text>
        </Box>
      )}

      {/* Footer / Status Message / Controls */}
      <Box flexDirection="column" marginTop={1}>
        {statusMessage && (
          <Box marginBottom={0}>
            <Text italic color="cyan">
              ℹ {statusMessage}
            </Text>
          </Box>
        )}
        <Box flexDirection="row" gap={1} flexWrap="wrap">
          <Text bold color="gray">Controls: </Text>
          <Text color="white">Tab: Focus</Text>
          <Text color="dim">|</Text>
          <Text color="white">r: Run Round</Text>
          <Text color="dim">|</Text>
          <Text color="white">w: Weeks List</Text>
          <Text color="dim">|</Text>
          <Text color="white">e: Set Event</Text>
          <Text color="dim">|</Text>
          <Text color="white">/: Search</Text>
          <Text color="dim">|</Text>
          <Text color="white">Esc: Clear</Text>
          <Text color="dim">|</Text>
          <Text color="white">c: Chart</Text>
          <Text color="dim">|</Text>
          <Text color="white">m: Summary</Text>
          <Text color="dim">|</Text>
          <Text color="white">s: Save</Text>
          <Text color="dim">|</Text>
          <Text color="white">q: Quit</Text>
        </Box>
      </Box>
    </Box>
  )
}
