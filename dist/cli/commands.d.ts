export interface CLIOptions {
    command: string;
    world?: string;
    event?: string;
    rounds: number;
    outPath?: string;
    concurrency: number;
    scale?: string;
    tui?: boolean;
    args: string[];
}
export declare function parseArgs(argv: string[]): CLIOptions;
