import { ARegistry } from "../a2a/registry";
import { MessageBus } from "../a2a/bus";
import { awaken } from "./awaken";
import { opine } from "./opine";
import { discuss } from "./discuss";
import { evolve } from "./evolve";
import { RelationshipGraph } from "./relationship";
import { report } from "./reporter";
import { callLLM } from "../lib/llm";
import { composePrompt, loadPromptFragment } from "../lib/prompt-loader";
export class Simulation {
    manager;
    constructor(manager) {
        this.manager = manager;
    }
    async run(worldId, eventInput, rounds) {
        const world = this.manager.load(worldId);
        if (!world)
            throw new Error(`World ${worldId} not found`);
        const event = {
            id: `e-${Date.now()}`,
            type: "user-input",
            content: eventInput,
            timestamp: Date.now(),
        };
        this.manager.addEvent(worldId, event);
        const registry = new ARegistry();
        const bus = new MessageBus();
        const relGraph = world.relationshipEdges
            ? RelationshipGraph.fromEdges(world.relationshipEdges)
            : new RelationshipGraph();
        for (const p of world.ps) {
            const roleFrag = loadPromptFragment(`roles/${p.role}.prompt`);
            registry.register({
                id: p.id, name: p.name, description: p.personality,
                district: p.district, group: p.group, role: p.role,
                communicationStyle: (roleFrag.metadata.speech_style
                    ? [String(roleFrag.metadata.speech_style)]
                    : []).concat(roleFrag.metadata.traits ? roleFrag.metadata.traits : []),
                topics: world.activeTopics,
                socialBehavior: p.behavior,
            });
        }
        const startRound = this.manager.loadResults(worldId).length;
        const results = [];
        for (let i = 0; i < rounds; i++) {
            const awakened = await awaken(world, event, registry, async (ps, ev) => {
                const response = await callLLM("You are a simulation director. Select which agents would react to this event. Return a JSON array of agent ids.", `Event: ${ev.content}\nAgents: ${JSON.stringify(ps.map((p) => ({ id: p.id, role: p.role, personality: p.personality })))}`);
                try {
                    const selected = JSON.parse(response);
                    return ps.filter((p) => selected.includes(p.id));
                }
                catch {
                    return ps.slice(0, Math.ceil(ps.length / 2));
                }
            });
            const opinions = await opine(awakened, event, async (p, ev, context, topics) => {
                const prompt = composePrompt(p, {
                    worldHistory: world.history || "Nothing notable yet.",
                    activeTopics: world.activeTopics,
                    stances: p.stances.map((s) => `${s.topic}: ${s.position}`).join("\n"),
                });
                const response = await callLLM(prompt, `Event: ${ev.content}\nConsidering your current positions, what is your opinion?`);
                return { pId: p.id, content: response, type: "opinion" };
            });
            let allMessages = [];
            if (opinions.length >= 2) {
                allMessages = await discuss(bus, registry, opinions, event.id, relGraph, async (ctx) => {
                    const opinionIds = ctx.opinions.map((o) => o.pId);
                    const pContexts = opinionIds.map((id) => {
                        const allies = ctx.graph.findAllies(id);
                        const rivals = ctx.graph.findRivals(id);
                        return `${id}: allies=[${allies.join(",")}] rivals=[${rivals.join(",")}]`;
                    }).join("\n");
                    const response = await callLLM("You are a discussion moderator. Given these opinions and relationship contexts, generate debate responses between agents. Return a JSON array of messages, each having the keys: id, from, to, type (opinion|rebuttal|proposal|challenge|support|question), content.", `${pContexts}\n${JSON.stringify(ctx.opinions)}`);
                    try {
                        const parsed = JSON.parse(response);
                        return parsed.map((m, idx) => {
                            const from = m.from || m.sender || m.senderId || m.fromId || "";
                            const to = m.to || m.receiver || m.recipient || m.target || "";
                            const type = m.type || m.messageType || "rebuttal";
                            const content = m.content || m.message || m.text || m.body || "";
                            const id = m.id || `m-${Date.now()}-${idx}`;
                            const context = m.context || event.id;
                            const timestamp = m.timestamp || Date.now();
                            return { id, from, to, type, content, context, timestamp };
                        });
                    }
                    catch {
                        return [];
                    }
                });
            }
            const updatedPs = await evolve(world.ps, allMessages, async (p, msgs, currentStances) => {
                const response = await callLLM(composePrompt(p, {
                    worldHistory: world.history || "Nothing notable.",
                    activeTopics: world.activeTopics,
                    stances: p.stances.map((s) => `${s.topic}: ${s.position}`).join("\n"),
                }), `You heard these messages: ${msgs.map((m) => `${m.from}: ${m.content}`).join("\n")}\nHas any of your positions changed? Respond with a JSON array of { topic, position, confidence }.`);
                const newStances = (() => {
                    try {
                        return JSON.parse(response);
                    }
                    catch {
                        return p.stances;
                    }
                })();
                return {
                    ...p,
                    stances: newStances,
                    memory: [...p.memory.slice(-20), `Round ${i + 1}: ${response}`],
                };
            });
            world.ps = updatedPs;
            for (const p of updatedPs) {
                for (const other of updatedPs) {
                    if (other.id === p.id)
                        continue;
                    let agreements = 0;
                    let disagreements = 0;
                    for (const stance of p.stances) {
                        const otherStance = other.stances.find((s) => s.topic === stance.topic);
                        if (!otherStance)
                            continue;
                        const diff = Math.abs(stance.confidence - otherStance.confidence);
                        if (diff < 0.3)
                            agreements++;
                        else if (diff > 0.7)
                            disagreements++;
                    }
                    if (agreements > disagreements) {
                        relGraph.setAffinity(p.id, other.id, 1, `agreed on ${agreements} topics`);
                    }
                    else if (disagreements > agreements) {
                        relGraph.setAffinity(p.id, other.id, -1, `disagreed on ${disagreements} topics`);
                    }
                }
            }
            for (const p of updatedPs) {
                p.relationshipSummary = relGraph.summarize(p.id);
            }
            world.relationshipEdges = relGraph.toEdges();
            const summary = await report(world, opinions, allMessages, async (context) => {
                return callLLM("You are an impartial reporter summarizing a week of public opinion.", context);
            });
            world.history = summary;
            world.activeTopics = [eventInput.slice(0, 50)];
            results.push({ round: startRound + i + 1, opinions, messages: allMessages, summary });
        }
        this.manager.save(world);
        try {
            const existingResults = this.manager.loadResults(worldId);
            const nextResults = [...existingResults, ...results];
            this.manager.saveResults(worldId, nextResults);
        }
        catch {
            // ignore
        }
        return results;
    }
}
