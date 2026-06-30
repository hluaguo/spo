export async function discuss(bus, registry, opinions, context, graph, generateResponses) {
    const responses = await generateResponses({ opinions, registry, graph });
    for (const msg of responses) {
        bus.send(msg);
    }
    return responses;
}
