import { Command } from "commander";
class ParseResult {
    options;
    constructor(options) {
        this.options = options;
    }
}
function parseConcurrency(argv) {
    const idx = argv.indexOf("--concurrency");
    if (idx !== -1 && idx + 1 < argv.length) {
        const val = parseInt(argv[idx + 1], 10);
        return val > 0 ? val : 5;
    }
    return 5;
}
export function parseArgs(argv) {
    const tui = argv.includes("--tui");
    const cleanArgv = argv.filter((arg) => arg !== "--tui");
    const [cmd, ...rest] = cleanArgv;
    if (tui && (!cmd || cmd.startsWith("-"))) {
        return {
            command: "run",
            rounds: 1,
            concurrency: parseConcurrency(cleanArgv),
            tui,
            args: [],
        };
    }
    // Handle default "spo <world> <event> <rounds>" before commander
    // (can't rely on commander for this since event is multi-word)
    if (cmd && !["init", "list", "provider", "status", "transcript", "generate", "help", "--help", "-h"].includes(cmd)) {
        const event = rest[0] || "";
        const roundsArg = rest[1];
        const rounds = Math.max(1, parseInt(roundsArg || "1", 10) || 1);
        // Check for --out flag
        const outIdx = rest.indexOf("--out");
        const outPath = outIdx !== -1 && outIdx + 1 < rest.length ? rest[outIdx + 1] : undefined;
        return {
            command: "run",
            world: cmd,
            event: event === "" ? undefined : event,
            rounds,
            outPath,
            concurrency: parseConcurrency(cleanArgv),
            tui,
            args: [cmd, event, roundsArg || "1"],
        };
    }
    const program = new Command();
    program.exitOverride();
    program.showHelpAfterError(false);
    program
        .name("spo")
        .description("Simulated Public Opinion — CLI tool")
        .version("0.1.0");
    program
        .command("init <name>")
        .description("Create a new world (or use a preset name)")
        .option("--scale <scale>", "Population scale (small|medium|large)")
        .action((name, opts) => {
        throw new ParseResult({ command: "init", args: [name], rounds: 1, concurrency: parseConcurrency(argv), scale: opts.scale });
    });
    program
        .command("list")
        .description("List all worlds")
        .action(() => {
        throw new ParseResult({ command: "list", rounds: 1, args: [], concurrency: parseConcurrency(argv) });
    });
    program
        .command("status <world>")
        .description("Show world details")
        .action((world) => {
        throw new ParseResult({ command: "status", world, rounds: 1, args: [world], concurrency: parseConcurrency(argv) });
    });
    program
        .command("generate <description> [scale]")
        .description("Generate a world from a description")
        .action((description, scale) => {
        throw new ParseResult({ command: "generate", args: scale ? [description, scale] : [description], rounds: 1, concurrency: parseConcurrency(argv) });
    });
    program
        .command("transcript <world> [file]")
        .description("Export world transcript as markdown")
        .action((world, file) => {
        const args = file ? [world, file] : [world];
        throw new ParseResult({ command: "transcript", world, rounds: 1, args, concurrency: parseConcurrency(argv) });
    });
    const providerCmd = program
        .command("provider")
        .description("Manage LLM provider");
    providerCmd
        .command("current")
        .description("Show active provider")
        .action(() => {
        throw new ParseResult({ command: "provider-current", rounds: 1, args: [], concurrency: parseConcurrency(argv) });
    });
    providerCmd
        .command("set <type> <key> [extra] [model]")
        .description("Configure LLM provider (openai|anthropic|openai-compatible)")
        .action((type, key, extra, model) => {
        const args = [type, key, extra, model].filter((x) => x !== undefined);
        throw new ParseResult({ command: "provider-set", args, rounds: 1, concurrency: parseConcurrency(argv) });
    });
    try {
        program.parse(argv, { from: "user" });
    }
    catch (e) {
        if (e instanceof ParseResult)
            return e.options;
        if (e instanceof Error && e.exitCode === 0) {
            return { command: "help", rounds: 1, args: [], concurrency: parseConcurrency(argv) };
        }
        throw e;
    }
    return { command: "help", rounds: 1, args: [], concurrency: parseConcurrency(argv) };
}
