export function getStanceSummary(stances) {
    if (stances.length === 0)
        return "neutral";
    return stances.map((s) => `${s.topic}: ${s.position} (${Math.round(s.confidence * 100)}%)`).join("; ");
}
