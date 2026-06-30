export class ARegistry {
    cards = new Map();
    register(card) {
        this.cards.set(card.id, card);
    }
    get(id) {
        return this.cards.get(id) ?? null;
    }
    all() {
        return Array.from(this.cards.values());
    }
    findByRole(role) {
        return this.all().filter((c) => c.role === role);
    }
    findByDistrict(district) {
        return this.all().filter((c) => c.district === district);
    }
    findByTopic(topic) {
        return this.all().filter((c) => c.topics.some((t) => t.toLowerCase().includes(topic.toLowerCase())));
    }
}
