import { describe, expect, it } from "vitest"
import { RateLimiter } from "../../src/lib/rate-limiter"

describe("RateLimiter", () => {
  it("limits concurrent calls", async () => {
    const limiter = new RateLimiter(2)
    let concurrent = 0
    let maxConcurrent = 0
    const task = async () => {
      concurrent++
      maxConcurrent = Math.max(maxConcurrent, concurrent)
      await new Promise((r) => setTimeout(r, 50))
      concurrent--
    }
    const promises = Array.from({ length: 10 }, () => limiter.acquire(task))
    await Promise.all(promises)
    expect(maxConcurrent).toBeLessThanOrEqual(2)
  })

  it("executes all calls", async () => {
    const limiter = new RateLimiter(5)
    let count = 0
    const promises = Array.from({ length: 20 }, () => limiter.acquire(async () => { count++ }))
    await Promise.all(promises)
    expect(count).toBe(20)
  })

  it("handles error propagation", async () => {
    const limiter = new RateLimiter(5)
    const err = new Error("test error")
    await expect(limiter.acquire(async () => { throw err })).rejects.toThrow("test error")
  })

  it("supports setMaxConcurrent", async () => {
    const limiter = new RateLimiter(5)
    limiter.setMaxConcurrent(1)
    let concurrent = 0
    let maxConcurrent = 0
    const task = async () => {
      concurrent++
      maxConcurrent = Math.max(maxConcurrent, concurrent)
      await new Promise((r) => setTimeout(r, 30))
      concurrent--
    }
    const promises = Array.from({ length: 5 }, () => limiter.acquire(task))
    await Promise.all(promises)
    expect(maxConcurrent).toBe(1)
  })

  it("serializes with concurrency of 1", async () => {
    const limiter = new RateLimiter(1)
    const order: number[] = []
    const task = async (n: number) => {
      await new Promise((r) => setTimeout(r, 10))
      order.push(n)
    }
    await Promise.all([1, 2, 3].map((n) => limiter.acquire(() => task(n))))
    expect(order).toEqual([1, 2, 3])
  })
})
