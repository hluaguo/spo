import type { P2PMessage } from "./types"

type Subscriber = (msg: P2PMessage) => void

export class MessageBus {
  private subscribers = new Map<string, Set<Subscriber>>()
  private history: P2PMessage[] = []

  subscribe(pId: string, callback: Subscriber): () => void {
    if (!this.subscribers.has(pId)) {
      this.subscribers.set(pId, new Set())
    }
    this.subscribers.get(pId)!.add(callback)
    return () => {
      this.subscribers.get(pId)?.delete(callback)
    }
  }

  send(message: P2PMessage): void {
    this.history.push(message)
    if (message.to === "all") {
      for (const subs of this.subscribers.values()) {
        subs.forEach((cb) => cb(message))
      }
    } else {
      const targets = Array.isArray(message.to) ? message.to : [message.to]
      for (const target of targets) {
        this.subscribers.get(target)?.forEach((cb) => cb(message))
      }
    }
  }

  getMessages(): P2PMessage[] {
    return this.history
  }
}
