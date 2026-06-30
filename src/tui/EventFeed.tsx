import React from "react"
import { Box, Text } from "ink"
import type { RoundResult } from "../simulation/loop"

export interface FeedItem {
  key: string
  type: "round-header" | "opinion" | "message"
  round: number
  color: string
  text: string
  from?: string
  to?: string
  msgType?: string
  content?: string
}

interface EventFeedProps {
  feedItems: FeedItem[]
  selectedIndex: number
  isFocused: boolean
  visibleHeight?: number
}

export const EventFeed: React.FC<EventFeedProps> = ({
  feedItems,
  selectedIndex,
  isFocused,
  visibleHeight = 12,
}) => {



  // Scroll window logic
  let startIndex = 0
  if (selectedIndex >= visibleHeight) {
    startIndex = selectedIndex - visibleHeight + 1
  }

  // Ensure startIndex is valid
  startIndex = Math.max(0, Math.min(startIndex, feedItems.length - visibleHeight))
  const visibleItems = feedItems.slice(startIndex, startIndex + visibleHeight)

  return (
    <Box flexDirection="column" height="100%">
      {feedItems.length === 0 ? (
        <Box padding={1}>
          <Text color="dim">No simulation rounds run yet. Press 'r' to run one.</Text>
        </Box>
      ) : (
        visibleItems.map((item, idx) => {
          const globalIdx = startIndex + idx
          const isSelected = globalIdx === selectedIndex && isFocused

          return (
            <Box key={item.key} flexDirection="row">
              {isSelected ? (
                <Text color="cyan">▶ </Text>
              ) : (
                <Text color="dim">  </Text>
              )}
              {item.type === "round-header" ? (
                <Box width="100%" justifyContent="center">
                  <Text color={item.color} bold>
                    {item.text}
                  </Text>
                </Box>
              ) : (
                <Text color={item.color} wrap="truncate-end">
                  {item.text}
                </Text>
              )}
            </Box>
          )
        })
      )}
      {feedItems.length > visibleHeight && (
        <Box marginTop={0} justifyContent="center">
          <Text color="dim">
            [↑/↓ Scroll | {selectedIndex + 1}/{feedItems.length}]
          </Text>
        </Box>
      )}
    </Box>
  )
}
