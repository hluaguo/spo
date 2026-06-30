export type P2PMessageType = "opinion" | "rebuttal" | "proposal" | "challenge" | "support" | "question";
export interface PAgentCard {
    id: string;
    name: string;
    description: string;
    district: string;
    group: string;
    role: string;
    communicationStyle: string[];
    topics: string[];
    socialBehavior: string;
}
export interface P2PMessage {
    id: string;
    from: string;
    to: string | string[];
    type: P2PMessageType;
    content: string;
    context: string;
    timestamp: number;
}
