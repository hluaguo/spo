export async function opine(ps, event, generateOpinion, contextMessages = []) {
    return Promise.all(ps.map((p) => generateOpinion(p, event, contextMessages)));
}
