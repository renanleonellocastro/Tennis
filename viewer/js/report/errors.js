// The errors of one player told apart: on the own serve or on the return, and set by set. An error is a point lost
// in the net, out or with a double fault, which only a match marked at the detailed level tells for every point.
import { playedPoints, tally } from './tally.js';

const KIND_OF_ENDING = Object.freeze({ error_net: 'net', error_out: 'out' });
export const ERROR_KINDS = Object.freeze(['net', 'out', 'doubleFault']);

/** The kind of error the player made to lose the point, or null when the point did not end in an error of theirs. */
export function errorOf(point, key) {
  if (point.winner === key) {
    return null;
  }
  return point.isDoubleFault ? 'doubleFault' : KIND_OF_ENDING[point.ending] ?? null;
}

/** Whether the log tells any error at all: a detailed match can still be marked without how points ended. */
export function hasErrors(report) {
  return report.points.some((point) => errorOf(point, 'me') !== null || errorOf(point, 'opponent') !== null);
}

export function errorsByRole(report, key) {
  const played = playedPoints(report.points);
  const isError = (point) => errorOf(point, key) !== null;
  return {
    serve: tally(played.filter((point) => point.server === key), isError),
    return: tally(played.filter((point) => point.server !== key), isError),
  };
}

function setErrors(points, key) {
  const kinds = points.map((point) => errorOf(point, key));
  const counts = Object.fromEntries(ERROR_KINDS.map((kind) => [kind, kinds.filter((item) => item === kind).length]));
  return { ...counts, total: kinds.filter(Boolean).length, points: points.length };
}

/** Each set with a point played, the open one included, with the errors of the player in it. */
export function errorsBySet(report, key) {
  const played = playedPoints(report.points);
  const numbers = [...new Set(played.map((point) => point.set))];
  return numbers.map((number) => ({ number, ...setErrors(played.filter((point) => point.set === number), key) }));
}
