import { describe, it, expect, beforeEach } from "vitest"
import { MessageBus } from "../../src/a2a/bus"
import type { P2PMessage } from "../../src/a2a/types"

describe("MessageBus", () => {
  let bus: MessageBus

  beforeEach(() => {
    bus = new MessageBus()
  })

  it("delivers message to subscriber", () => {
    const received: P2PMessage[] = []
    bus.subscribe("p-2", (msg) => received.push(msg))

    const msg: P2PMessage = {
      id: "m-1", from: "p-1", to: "p-2", type: "opinion",
      content: "hello", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(1)
    expect(received[0].content).toBe("hello")
  })

  it("does not deliver to non-recipient", () => {
    const received: P2PMessage[] = []
    bus.subscribe("p-3", (msg) => received.push(msg))

    const msg: P2PMessage = {
      id: "m-1", from: "p-1", to: "p-2", type: "opinion",
      content: "hello", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(0)
  })

  it("delivers broadcast messages to all subscribers", () => {
    const received: P2PMessage[] = []
    bus.subscribe("p-1", (msg) => received.push(msg))
    bus.subscribe("p-2", (msg) => received.push(msg))

    const msg: P2PMessage = {
      id: "m-1", from: "p-3", to: "all", type: "opinion",
      content: "broadcast", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(2)
  })

  it("unsubscribes a recipient", () => {
    const received: P2PMessage[] = []
    const unsub = bus.subscribe("p-1", (msg) => received.push(msg))
    unsub()
    const msg: P2PMessage = {
      id: "m-1", from: "p-2", to: "p-1", type: "opinion",
      content: "test", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(received).toHaveLength(0)
  })

  it("returns message history", () => {
    const msg: P2PMessage = {
      id: "m-1", from: "p-1", to: "p-2", type: "opinion",
      content: "test", context: "e-1", timestamp: 1,
    }
    bus.send(msg)
    expect(bus.getMessages()).toHaveLength(1)
  })
})
