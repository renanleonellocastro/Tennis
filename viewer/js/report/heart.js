// Heart rate facts of the watch owner: on the points each player won, in each set, on the points split by what
// they meant, and the peak.
import { gameAt } from './court.js';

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

// Comparisons of the heart rate on the points, each side kept only when it has enough points to mean something.
const MIN_RATED_POINTS = 3;
const IS_PRESSURE = (point) => point.isBreakPoint || point.isSetPoint;
const SPLITS = Object.freeze([
  { key: 'result', sides: [(point) => point.winner === ME, (point) => point.winner === OPPONENT] },
  { key: 'role', sides: [(point) => point.server === ME, (point) => point.server === OPPONENT] },
  { key: 'pressure', sides: [IS_PRESSURE, (point) => !IS_PRESSURE(point)] },
]);

function sideAverage(rated, belongs) {
  const rates = rated.filter(belongs).map((point) => point.heartRate);
  return rates.length < MIN_RATED_POINTS ? null : average(rates);
}

/** Won against lost points, serving against returning, pressure points against the others. */
export function heartSplits(report) {
  const rated = report.points.filter((point) => point.winner !== null && point.heartRate !== null);
  const splits = SPLITS.map(({ key, sides }) => ({ key, values: sides.map((belongs) => sideAverage(rated, belongs)) }));
  return splits.filter((split) => split.values.every((value) => value !== null));
}

/** The highest sample and the game it fell in; the game is null when it came before or after the games. */
export function heartPeak(report) {
  const peak = report.heart.reduce((found, sample) => (sample.rate > found.rate ? sample : found));
  const isInGames = report.games.length > 0 && peak.time <= report.games.at(-1).endTime;
  return { ...peak, game: isInGames ? report.games[gameAt(report.games, peak.time)] : null };
}
