#!/usr/bin/env node
import fs from "node:fs";
import { parseArgs } from "./cli/commands";
import { getStanceSummary } from "./world/types";
import { rateLimiter } from "./lib/llm";
import { WorldManager } from "./world/manager";
import { getPreset } from "./world/presets";
import { generateWorld } from "./world/generator";
import { Simulation } from "./simulation/loop";
import { saveConfig, loadConfig } from "./provider/config";
import { logger } from "./lib/logger";
import { startTUI } from "./tui";
async function main() {
    const argv = process.argv.slice(2);
    const options = parseArgs(argv);
    rateLimiter.setMaxConcurrent(options.concurrency);
    const manager = new WorldManager();
    switch (options.command) {
        case "init": {
            const name = options.args[0] || "default";
            const preset = getPreset(name, options.scale);
            if (preset) {
                const world = manager.create(preset.name, preset);
                logger.success(`World "${world.name}" created from preset (id: ${world.id})`);
                logger.info(`${world.ps.length} Ps across ${world.districts.length} districts`);
            }
            else {
                const world = manager.create(name);
                logger.success(`World "${world.name}" created (id: ${world.id})`);
                logger.info("No Ps yet. Use a preset or wait for --generate.");
            }
            break;
        }
        case "list": {
            const worlds = manager.list();
            if (worlds.length === 0) {
                logger.info("No worlds yet. Run `spo init <name>` to create one.");
            }
            else {
                for (const w of worlds) {
                    logger.info(`${w.id}  ${w.name}  (${w.pCount} Ps, created ${new Date(w.created).toLocaleDateString()})`);
                }
            }
            break;
        }
        case "provider-current": {
            const config = loadConfig();
            if (!config) {
                logger.info("No provider configured. Run `spo provider set` to configure one.");
            }
            else {
                logger.info(`Provider: ${config.provider}`);
                if (config.baseUrl)
                    logger.info(`Base URL: ${config.baseUrl}`);
            }
            break;
        }
        case "provider-set": {
            const [type, keyOrUrl, extraKey, modelArg] = options.args;
            if (!type || !keyOrUrl) {
                logger.error("Usage: spo provider set <openai|anthropic|openai-compatible> <api-key> [base-url] [model]");
                process.exit(1);
            }
            let config;
            if (type === "openai-compatible") {
                config = { provider: "openai-compatible", apiKey: extraKey || "", baseUrl: keyOrUrl, model: modelArg || "" };
            }
            else if (type === "openai" || type === "anthropic") {
                config = { provider: type, apiKey: keyOrUrl, baseUrl: "", model: extraKey || "" };
            }
            else {
                logger.error(`Unknown provider: ${type}`);
                process.exit(1);
            }
            saveConfig(config);
            logger.success(`Provider set to ${config.provider}${config.model ? ` (model: ${config.model})` : ""}`);
            break;
        }
        case "status": {
            if (!options.world) {
                logger.error("Usage: spo status <world-id>");
                process.exit(1);
            }
            const world = manager.load(options.world);
            if (!world) {
                logger.error(`World "${options.world}" not found`);
                process.exit(1);
            }
            logger.info(`World: ${world.name}`);
            logger.info(`Ps: ${world.ps.length}`);
            logger.info(`Districts: ${world.districts.length}`);
            logger.info(`Groups: ${world.groups.length}`);
            logger.info(`Events: ${world.timeline.length}`);
            logger.info(`Active topics: ${world.activeTopics.join(", ") || "none"}`);
            break;
        }
        case "generate": {
            const config = loadConfig();
            if (!config) {
                logger.error("No LLM provider configured. Run `spo provider set` first.");
                process.exit(1);
            }
            const [description, scaleArg] = options.args;
            const scale = scaleArg || options.scale;
            const world = await generateWorld(description, manager, scale);
            logger.success(`World "${world.name}" generated (id: ${world.id})`);
            logger.info(`${world.ps.length} Ps across ${world.districts.length} districts, ${world.groups.length} groups`);
            break;
        }
        case "run": {
            const config = loadConfig();
            if (!config) {
                logger.error("No LLM provider configured. Run `spo provider set` first.");
                process.exit(1);
            }
            if (options.tui) {
                const worldId = options.world || null;
                await startTUI(worldId, options.event || null);
                break;
            }
            if (!options.world) {
                logger.error("Usage: spo <world-id> <event-topic> <rounds>");
                process.exit(1);
            }
            const world = manager.load(options.world);
            if (!world) {
                logger.error(`World "${options.world}" not found`);
                process.exit(1);
            }
            if (world.ps.length === 0) {
                logger.error(`World "${options.world}" has no Ps. Add Ps first or use --generate.`);
                process.exit(1);
            }
            const sim = new Simulation(manager);
            logger.start(`Running ${options.rounds} round(s) on "${world.name}"...`);
            const results = await sim.run(world.id, options.event, options.rounds);
            let md = "";
            for (const r of results) {
                logger.box(`Round ${r.round}`);
                md += `## Round ${r.round}\n\n`;
                if (r.opinions.length > 0) {
                    for (const o of r.opinions) {
                        logger.info(`[${o.pId}] (${o.type}) ${o.content}`);
                        md += `- **${o.pId}** (${o.type}): ${o.content}\n`;
                    }
                }
                else {
                    logger.info("  No opinions this round.");
                }
                if (r.messages.length > 0) {
                    logger.info("── Debate ──");
                    md += `\n### Debate\n\n`;
                    for (const m of r.messages) {
                        logger.info(`  ${m.from} → ${m.to}: ${m.content}`);
                        md += `- **${m.from}** → ${m.to}: ${m.content}\n`;
                    }
                }
                md += `\n### Summary\n\n${r.summary}\n\n`;
                logger.info(`\nNews: ${r.summary}`);
            }
            if (options.outPath) {
                fs.writeFileSync(options.outPath, `# ${world.name}: ${options.event}\n\n${md}`, "utf-8");
                logger.success(`Transcript saved to ${options.outPath}`);
            }
            break;
        }
        case "transcript": {
            if (!options.world) {
                logger.error("Usage: spo transcript <world-id>");
                process.exit(1);
            }
            const world = manager.load(options.world);
            if (!world) {
                logger.error(`World "${options.world}" not found`);
                process.exit(1);
            }
            const outPath = options.args[1] || `${world.name.replace(/\s+/g, "-")}-transcript.md`;
            let md = `# ${world.name} — Full Transcript\n\n`;
            md += `**Created:** ${new Date(world.created).toLocaleString()}\n\n`;
            md += `**Population:** ${world.ps.length} Ps across ${world.districts.length} districts\n\n`;
            md += `**Active Topics:** ${world.activeTopics.join(", ") || "none"}\n\n`;
            md += `## Agents\n\n`;
            for (const p of world.ps) {
                md += `- **${p.id}** (${p.name}): ${p.role} in ${p.district} (${p.group})\n`;
                md += `  - Stance: ${getStanceSummary(p.stances)}\n`;
                md += `  - Personality: ${p.personality}\n`;
            }
            md += `\n## Timeline\n\n`;
            if (world.timeline.length === 0) {
                md += "_No events yet._\n";
            }
            else {
                for (const event of world.timeline) {
                    md += `- **[${event.type}]** ${new Date(event.timestamp).toLocaleString()}: ${event.content}\n`;
                }
            }
            if (world.history) {
                md += `\n## World History\n\n${world.history}\n`;
            }
            fs.writeFileSync(outPath, md, "utf-8");
            logger.success(`Transcript written to ${outPath}`);
            break;
        }
        case "help":
        default:
            logger.info("spo — Simulated Public Opinion");
            logger.info("Commands:");
            logger.info("  init <name>                  Create a new world");
            logger.info("  generate <desc> [scale]      Generate a world from a description");
            logger.info("  list                         List worlds");
            logger.info("  <world> <event> <rounds>      Run simulation");
            logger.info("  <world> <event> <rounds> --out <file>  Run + save transcript");
            logger.info("  transcript <world> [file]     Export world transcript as markdown");
            logger.info("  status <world>               Show world details");
            logger.info("  provider set <type> <key>     Configure LLM provider");
            logger.info("  --concurrency <n>             Set LLM API concurrency (default: 5)");
    }
}
main().catch((err) => logger.error(err));
