export declare function getConfigPath(): string;
export declare const CONFIG_PATH: string;
export interface ProviderConfig {
    provider: "openai" | "anthropic" | "openai-compatible";
    apiKey: string;
    baseUrl: string;
    model: string;
}
export declare function ensureSpoDir(): void;
export declare function saveConfig(config: ProviderConfig): void;
export declare function loadConfig(): ProviderConfig | null;
export declare function getProvider(): ProviderConfig | null;
