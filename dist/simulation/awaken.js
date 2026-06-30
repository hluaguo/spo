export async function awaken(world, event, registry, selectPs) {
    if (world.ps.length === 0)
        return [];
    return selectPs(world.ps, event);
}
