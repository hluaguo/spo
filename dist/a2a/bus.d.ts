import type { P2PMessage } from "./types";
type Subscriber = (msg: P2PMessage) => void;
export declare class MessageBus {
    private subscribers;
    private history;
    subscribe(pId: string, callback: Subscriber): () => void;
    send(message: P2PMessage): void;
    getMessages(): P2PMessage[];
}
export {};
