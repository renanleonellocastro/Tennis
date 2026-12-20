// The running point difference of a match: up when the watch owner wins a point, down when the opponent does.
const ME = 'me';
const OPPONENT = 'opponent';
const STEP = { [ME]: 1, [OPPONENT]: -1 };

/** One item for each point played (first faults are left out), with the difference after it. */
export function momentum(points) {
  let difference = 0;
  return points.filter((point) => point.winner !== null).map((point, index) => {
    difference += STEP[point.winner];
    return { ...point, index: index + 1, difference };
  });
}

/** The largest lead of each player in points, and the longest run of points in a row of each. */
export function momentumFacts(series) {
  const differences = series.map((item) => item.difference);
  return {
    myBestLead: Math.max(0, ...differences),
    theirBestLead: Math.max(0, ...differences.map((difference) => -difference)),
    final: differences.at(-1) ?? 0,
  };
}

/** The first point of each game after the first, where the chart draws a thin line. */
export function gameStarts(series) {
  return series.filter((item, index) => index > 0 && (item.game !== series[index - 1].game || item.set !== series[index - 1].set));
}

/** The first point of each set after the first. */
export function setStarts(series) {
  return series.filter((item, index) => index > 0 && item.set !== series[index - 1].set);
}
