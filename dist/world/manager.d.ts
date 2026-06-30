import type { World, P, Event } from "./types";
export declare class WorldManager {
    private ensureDir;
    private filePath;
    create(name: string, seed?: Partial<World>): World;
    save(world: World): void;
    load(id: string): World | null;
    list(): {
        id: string;
        name: string;
        created: number;
        pCount: number;
    }[];
    addP(worldId: string, p: P): void;
    removeP(worldId: string, pId: string): void;
    addEvent(worldId: string, event: Event): void;
    saveCheckpoint(world: World, round: number): void;
    loadCheckpoint(worldId: string, round: number): World | null;
    saveResults(worldId: string, results: any[]): void;
    loadResults(worldId: string): any[];
    listCheckpoints(worldId: string): {
        round: number;
        filePath: string;
        created: number;
        topic: string;
    }[];
    delete(id: string): void;
}
