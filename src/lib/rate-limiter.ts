export class RateLimiter {
  private queue: (() => void)[] = []
  private active = 0

  constructor(private maxConcurrent: number = 5) {}

  setMaxConcurrent(n: number) {
    this.maxConcurrent = Math.max(1, n)
  }

  async acquire<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      await new Promise<void>((resolve) => this.queue.push(resolve))
    }
    this.active++
    try {
      return await fn()
    } finally {
      this.active--
      if (this.queue.length > 0) {
        const next = this.queue.shift()!
        next()
      }
    }
  }
}
