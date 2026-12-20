// The small counting pieces the statistics of the report share: points actually played and a part of a whole.
/** The entries that ended a point; a first fault ends none. */
export function playedPoints(points) {
  return points.filter((point) => point.winner !== null);
}

export function hasPlayedPoint(report) {
  return report.points.some((point) => point.winner !== null);
}

/** How many of the items pass, out of all of them; the rate is null when there was nothing to count. */
export function tally(items, passes) {
  const count = items.filter(passes).length;
  return { count, of: items.length, value: items.length === 0 ? null : count / items.length };
}

/** The points of a game told from the side of a player: [own, other]. */
export function scoreFor(score, key) {
  return key === 'me' ? score : [score[1], score[0]];
}

export function isWonBy(key) {
  return (item) => item.winner === key;
}
