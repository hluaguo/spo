export async function discuss(bus, registry, opinions, context, generateResponses) {
    const responses = await generateResponses(opinions, registry);
    for (const msg of responses) {
        bus.send(msg);
    }
    return responses;
}
