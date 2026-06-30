export async function report(world, opinions, messages, generate) {
    const context = [
        `World: ${world.name}`,
        `Background: ${world.history}`,
        `Active topics: ${world.activeTopics.join(", ")}`,
        `Opinions this round: ${opinions.length}`,
        `Messages exchanged: ${messages.length}`,
        `Opinion summary: ${opinions.map((o) => `${o.pId} (${o.type}): ${o.content}`).join("\n")}`,
    ].join("\n");
    return generate(context);
}
