import { Simulation } from "../simulation/loop"
import { WorldManager } from "../world/manager"
import type { RoundResult } from "../simulation/loop"

export class SimulationEngine {
  private sim: Simulation

  constructor(private manager: WorldManager) {
    this.sim = new Simulation(manager)
  }

  async runOneRound(worldId: string, eventInput: string): Promise<RoundResult> {
    const results = await this.sim.run(worldId, eventInput, 1)
    if (results.length === 0) {
      throw new Error("Simulation did not return any results")
    }
    return results[0]
  }
}
