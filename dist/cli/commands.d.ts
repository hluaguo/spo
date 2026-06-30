export interface CLIOptions {
    command: string;
    world?: string;
    event?: string;
    rounds: number;
    args: string[];
}
export declare function parseArgs(argv: string[]): CLIOptions;
