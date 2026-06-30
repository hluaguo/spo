import fs from "node:fs";
import path from "node:path";
import os from "node:os";
function worldsDir() {
    return process.env.SPO_WORLDS_DIR || path.join(os.homedir(), ".spo", "worlds");
}
export class WorldManager {
    ensureDir() {
        const dir = worldsDir();
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
    filePath(id) {
        return path.join(worldsDir(), `${id}.json`);
    }
    create(name, seed) {
        this.ensureDir();
        const world = {
            id: crypto.randomUUID().slice(0, 8),
            name,
            created: Date.now(),
            districts: seed?.districts ?? [],
            groups: seed?.groups ?? [],
            ps: seed?.ps ?? [],
            timeline: [],
            activeTopics: [],
            history: "",
            ...seed,
        };
        this.save(world);
        return world;
    }
    save(world) {
        this.ensureDir();
        fs.writeFileSync(this.filePath(world.id), JSON.stringify(world, null, 2), "utf-8");
    }
    load(id) {
        try {
            const data = fs.readFileSync(this.filePath(id), "utf-8");
            const world = JSON.parse(data);
            for (const p of world.ps) {
                if (p.stance && !p.stances) {
                    p.stances = [{ topic: "general", position: p.stance, confidence: 0.5 }];
                    delete p.stance;
                }
                if (!p.stances)
                    p.stances = [];
            }
            return world;
        }
        catch {
            return null;
        }
    }
    list() {
        this.ensureDir();
        const dir = worldsDir();
        const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.includes("-week-") && !f.endsWith("-results.json"));
        return files.map((f) => {
            const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8"));
            return { id: data.id, name: data.name, created: data.created, pCount: data.ps.length };
        });
    }
    addP(worldId, p) {
        const world = this.load(worldId);
        if (!world)
            throw new Error(`World ${worldId} not found`);
        world.ps.push(p);
        this.save(world);
    }
    removeP(worldId, pId) {
        const world = this.load(worldId);
        if (!world)
            throw new Error(`World ${worldId} not found`);
        world.ps = world.ps.filter((p) => p.id !== pId);
        this.save(world);
    }
    addEvent(worldId, event) {
        const world = this.load(worldId);
        if (!world)
            throw new Error(`World ${worldId} not found`);
        world.timeline.push(event);
        this.save(world);
    }
    saveCheckpoint(world, round) {
        this.ensureDir();
        const filePath = path.join(worldsDir(), `${world.id}-week-${round}.json`);
        fs.writeFileSync(filePath, JSON.stringify(world, null, 2), "utf-8");
    }
    loadCheckpoint(worldId, round) {
        try {
            const filePath = path.join(worldsDir(), `${worldId}-week-${round}.json`);
            const data = fs.readFileSync(filePath, "utf-8");
            const world = JSON.parse(data);
            return world;
        }
        catch {
            return null;
        }
    }
    saveResults(worldId, results) {
        this.ensureDir();
        const filePath = path.join(worldsDir(), `${worldId}-results.json`);
        fs.writeFileSync(filePath, JSON.stringify(results, null, 2), "utf-8");
    }
    loadResults(worldId) {
        try {
            const filePath = path.join(worldsDir(), `${worldId}-results.json`);
            if (!fs.existsSync(filePath))
                return [];
            const data = fs.readFileSync(filePath, "utf-8");
            return JSON.parse(data);
        }
        catch {
            return [];
        }
    }
    listCheckpoints(worldId) {
        this.ensureDir();
        const dir = worldsDir();
        const files = fs.readdirSync(dir).filter((f) => f.startsWith(`${worldId}-week-`) && f.endsWith(".json"));
        const results = files.map((f) => {
            const filePath = path.join(dir, f);
            const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
            const roundStr = f.replace(`${worldId}-week-`, "").replace(".json", "");
            const round = parseInt(roundStr, 10);
            return {
                round,
                filePath,
                created: data.created || Date.now(),
                topic: data.activeTopics[0] || "Initial State"
            };
        });
        results.sort((a, b) => a.round - b.round);
        return results;
    }
    delete(id) {
        const filePath = this.filePath(id);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        const resultsPath = path.join(worldsDir(), `${id}-results.json`);
        if (fs.existsSync(resultsPath)) {
            fs.unlinkSync(resultsPath);
        }
        // Clean up any checkpoints too
        this.ensureDir();
        const dir = worldsDir();
        const files = fs.readdirSync(dir).filter((f) => f.startsWith(`${id}-week-`) && f.endsWith(".json"));
        for (const f of files) {
            fs.unlinkSync(path.join(dir, f));
        }
    }
}
