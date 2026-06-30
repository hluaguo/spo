export interface CLIOptions {
  command: string
  world?: string
  event?: string
  rounds: number
  args: string[]
}

export function parseArgs(argv: string[]): CLIOptions {
  const [cmd, ...rest] = argv

  if (!cmd) return { command: "help", rounds: 1, args: [] }

  switch (cmd) {
    case "init":
      return { command: "init", args: rest, rounds: 1 }
    case "list":
      return { command: "list", rounds: 1, args: [] }
    case "provider":
      return { command: "provider-set", args: rest, rounds: 1 }
    case "status":
      return { command: "status", world: rest[0], rounds: 1, args: rest }
    default: {
      const world = cmd
      const event = rest[0] || ""
      const rounds = parseInt(rest[1], 10) || 1
      return { command: "run", world, event, rounds, args: rest }
    }
  }
}
