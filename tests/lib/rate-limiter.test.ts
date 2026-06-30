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
})
