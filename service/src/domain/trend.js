// The course of one metric over the saved matches, oldest first; a match without the value is left out.
const MIN_POINTS = 2;

/** Points of { playedAt, value } in time order, or null when fewer than two matches have the value. */
export function trendOf(entries, key) {
  const points = entries
    .filter((entry) => entry.kind === 'match' && entry.summary.metrics[key] !== null && entry.summary.metrics[key] !== undefined)
    .map((entry) => ({ playedAt: entry.playedAt, value: entry.summary.metrics[key] }))
    .sort((first, second) => first.playedAt.localeCompare(second.playedAt));
  return points.length >= MIN_POINTS ? points : null;
}
