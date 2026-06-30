export async function evolve(ps, allMessages, updateP) {
    return Promise.all(ps.map((p) => {
        const relevantMessages = allMessages.filter((m) => m.to === "all" || m.to === p.id || (Array.isArray(m.to) && m.to.includes(p.id)));
        return relevantMessages.length > 0 ? updateP(p, relevantMessages, p.stances) : p;
    }));
}
