import { Command } from "commander"

export interface CLIOptions {
  command: string
  world?: string
  event?: string
  rounds: number
  outPath?: string
  concurrency: number
  scale?: string
  tui?: boolean
  args: string[]
}

function makeDefault(overrides: Partial<CLIOptions> = {}): CLIOptions {
  return { command: "help", rounds: 1, concurrency: 5, args: [], ...overrides }
}

function parseConcurrency(argv: string[]): number {
  const idx = argv.indexOf("--concurrency")
  if (idx !== -1 && idx + 1 < argv.length) {
    const val = parseInt(argv[idx + 1], 10)
    return val > 0 ? val : 5
  }
  return 5
}

export function parseArgs(argv: string[]): CLIOptions {
  const tui = argv.includes("--tui")
  const cleanArgv = argv.filter((arg) => arg !== "--tui")
  const [cmd, ...rest] = cleanArgv

  // Bare `spo --tui`
  if (tui && (!cmd || cmd.startsWith("-"))) {
    return makeDefault({ command: "run", tui: true, concurrency: parseConcurrency(cleanArgv) })
  }

  // Bare `spo <world> <event> <rounds>` — first token isn't a known command
  if (cmd && !["init", "list", "provider", "status", "transcript", "generate", "help", "--help", "-h"].includes(cmd)) {
    const event = rest[0] || ""
    const roundsArg = rest[1]
    const rounds = Math.max(1, parseInt(roundsArg || "1", 10) || 1)
    const outIdx = rest.indexOf("--out")
    const outPath = outIdx !== -1 && outIdx + 1 < rest.length ? rest[outIdx + 1] : undefined
    return makeDefault({
      command: "run",
      world: cmd,
      event: event === "" ? undefined : event,
      rounds,
      outPath,
      concurrency: parseConcurrency(cleanArgv),
      tui,
      args: [cmd, event, roundsArg || "1"],
    })
  }

  // Strip --concurrency from argv before passing to commander (we handle it ourselves)
  const commanderArgv = cleanArgv.filter((_, i, a) => {
    if (a[i] === "--concurrency") return false
    if (i > 0 && a[i - 1] === "--concurrency") return false
    return true
  })

  // Named commands via commander
  let result: CLIOptions = makeDefault({ command: "help" })
  const program = new Command()
  program.exitOverride()
  program.showHelpAfterError(false)
  program.name("spo").description("Simulated Public Opinion — CLI tool").version("0.1.0")

  program
    .command("init <name>")
    .description("Create a new world (or use a preset name)")
    .option("--scale <scale>", "Population scale (small|medium|large)")
    .action((name: string, opts: { scale?: string }) => {
      result = makeDefault({ command: "init", args: [name], rounds: 1, concurrency: parseConcurrency(argv), scale: opts.scale })
    })

  program
    .command("list")
    .description("List all worlds")
    .action(() => {
      result = makeDefault({ command: "list", rounds: 1, args: [], concurrency: parseConcurrency(argv) })
    })

  program
    .command("status <world>")
    .description("Show world details")
    .action((world: string) => {
      result = makeDefault({ command: "status", world, rounds: 1, args: [world], concurrency: parseConcurrency(argv) })
    })

  program
    .command("generate <description> [scale]")
    .description("Generate a world from a description")
    .action((description: string, scale?: string) => {
      result = makeDefault({
        command: "generate",
        args: scale ? [description, scale] : [description],
        rounds: 1,
        concurrency: parseConcurrency(argv),
        scale,
      })
    })

  program
    .command("transcript <world> [file]")
    .description("Export world transcript as markdown")
    .action((world: string, file?: string) => {
      const args = file ? [world, file] : [world]
      result = makeDefault({ command: "transcript", world, rounds: 1, args, concurrency: parseConcurrency(argv) })
    })

  const providerCmd = program.command("provider").description("Manage LLM provider")

  providerCmd
    .command("current")
    .description("Show active provider")
    .action(() => {
      result = makeDefault({ command: "provider-current", rounds: 1, args: [], concurrency: parseConcurrency(argv) })
    })

  providerCmd
    .command("set <type> <key> [extra] [model]")
    .description("Configure LLM provider (openai|anthropic|openai-compatible)")
    .action((type: string, key: string, extra?: string, model?: string) => {
      const args = [type, key, extra, model].filter((x): x is string => x !== undefined)
      result = makeDefault({ command: "provider-set", args, rounds: 1, concurrency: parseConcurrency(argv) })
    })

  try {
    program.parse(commanderArgv, { from: "user" })
  } catch (e: any) {
    // commander throws with exitCode 0 for --help, --version
    if (e?.exitCode === 0) return makeDefault({ command: "help" })
    throw e
  }

  return result
}
