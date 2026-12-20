// Heart rate facts of the watch owner: on the points each player won, and in each set.
const ME = 'me';
const OPPONENT = 'opponent';

function average(values) {
  return values.length === 0 ? null : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function pointRates(points, winner) {
  return points.filter((point) => point.winner === winner && point.heartRate !== null).map((point) => point.heartRate);
}

/** Each set lasts from the end of the set before it (or the start) to the time its last point was marked. */
export function setWindows(sets, points) {
  const ends = points.filter((point) => point.closesSet).map((point) => point.time);
  return sets.map((set, index) => ({ number: set.number, from: index === 0 ? -Infinity : ends[index - 1], to: ends[index] }));
}

export function heartFacts(report) {
  const windows = setWindows(report.sets, report.points);
  const inWindow = ({ from, to }) => report.heart.filter((sample) => sample.time > from && sample.time <= to).map((sample) => sample.rate);
  return {
    onMyPoints: average(pointRates(report.points, ME)),
    onTheirPoints: average(pointRates(report.points, OPPONENT)),
    bySet: windows.map((window) => ({ number: window.number, average: average(inWindow(window)) })),
  };
}
