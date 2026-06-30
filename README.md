# SPO — Simulated Public Opinion

CLI tool that simulates public opinion by running a world of LLM-driven AI agents ("Ps") with diverse personalities, perspectives, and roles. Pipe events into a world and watch opinion evolve over rounds through emergent discussions, debates, and stance shifts — all LLM-driven, no hard thresholds or point systems.

## Quick Start

```bash
# Install dependencies
pnpm install

# Set up an LLM provider
pnpm dev -- provider set deepseek <api-key> https://api.deepseek.com deepseek-chat

# Create a world from a preset
pnpm dev -- init "Small Town USA"

# List worlds
pnpm dev -- list

# Run a simulation
pnpm dev -- <world-id> "New tax policy proposed" 3
```

## Commands

| Command | Description |
|---|---|
| `init <name>` | Create a new world (uses built-in preset if name matches) |
| `list` | List all worlds |
| `<world-id> <event> <rounds>` | Run simulation |
| `<world-id> <event> <rounds> --out <file>` | Run simulation + save transcript |
| `transcript <world-id> [file]` | Export world transcript as markdown |
| `status <world-id>` | Show world details |
| `provider set <type> <key>` | Configure LLM provider |
| `provider current` | Show active provider |
| `help` | Show help |

## Example

```bash
# Configure DeepSeek
pnpm dev -- provider set deepseek sk-abc123 https://api.deepseek.com deepseek-chat

# Create a world
pnpm dev -- init "Small Town USA"
# > World "Small Town USA" created from preset (id: a1b2c3d4)
# > 9 Ps across 3 districts

# Run 2 rounds of simulation
pnpm dev -- a1b2c3d4 "New tax policy proposed" 2
# > Running 2 round(s) on "Small Town USA"...
# > [p-1] (opinion) I oppose tax increases...
# > ── Debate ──
# > p-2 → p-1: But what about school funding?
# > News: This week, opinion split along urban/rural lines...

# Export full transcript
pnpm dev -- transcript a1b2c3d4
# > Transcript written to Small-Town-USA-transcript.md
```

## Architecture

```
CLI Layer          spo <world> <event> <rounds>
                   spo init / spo list / spo status

Engine Layer       SimulationLoop (awaken → opine → discuss → evolve → report)
                   MessageBus (in-process P-to-P routing)
                   WorldManager (CRUD, JSON persistence)

A2A Layer          ARegistry (P agent card registration + lookup)
                   PAgentCard, P2PMessage types

Provider Layer     Provider config (~/.spo/config.json)
                   OpenAI / Anthropic / OpenAI-compatible
```

Three layers, all in-process. A2A protocol types implemented in-process with no HTTP transport. The simulation loop is LLM-driven at every phase — the engine doesn't hardcode rules for when debates happen or stances shift.

## Configuration

Provider config stored at `~/.spo/config.json`:

```json
{
  "provider": "openai-compatible",
  "apiKey": "sk-abc123",
  "baseUrl": "<base-url>",
  "model": "<model>"
}
```

Worlds persist as JSON at `~/.spo/worlds/<world-id>.json`.
