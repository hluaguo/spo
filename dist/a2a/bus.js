export class MessageBus {
    subscribers = new Map();
    history = [];
    subscribe(pId, callback) {
        if (!this.subscribers.has(pId)) {
            this.subscribers.set(pId, new Set());
        }
        this.subscribers.get(pId).add(callback);
        return () => {
            this.subscribers.get(pId)?.delete(callback);
        };
    }
    send(message) {
        this.history.push(message);
        if (message.to === "all") {
            for (const subs of this.subscribers.values()) {
                subs.forEach((cb) => cb(message));
            }
        }
        else {
            const targets = Array.isArray(message.to) ? message.to : [message.to];
            for (const target of targets) {
                this.subscribers.get(target)?.forEach((cb) => cb(message));
            }
        }
    }
    getMessages() {
        return this.history;
    }
}
