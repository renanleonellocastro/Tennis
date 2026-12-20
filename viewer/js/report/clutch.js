// The points that weigh more than others, for one player: at 30-30, at deuce or the deciding point, with a game
// point, with a set point, and the tie breaks. Only the situations that happened in the match are kept.
import { isWonBy, playedPoints, tally } from './tally.js';

const THIRTY = 2;
const FORTY = 3;

function isRegular(point) {
  return !point.isTieBreak;
}

function isThirtyAll(point) {
  return isRegular(point) && point.score[0] === THIRTY && point.score[1] === THIRTY;
}

function isDeuce(point) {
  return isRegular(point) && point.score[0] === point.score[1] && point.score[0] >= FORTY;
}

const SITUATIONS = Object.freeze([
  { key: 'thirtyAll', select: (points) => points.filter(isThirtyAll) },
  { key: 'deuce', select: (points) => points.filter(isDeuce) },
  { key: 'gamePoints', select: (points, key) => points.filter((point) => point.gamePointFor.includes(key)) },
  { key: 'setPoints', select: (points, key) => points.filter((point) => point.setPointFor.includes(key)) },
]);

function tieBreaks(report, key) {
  return tally(report.games.filter((game) => game.isTieBreak), isWonBy(key));
}

/** One line per situation that either player met, each with the share of those points the player won. */
export function clutchLines(report) {
  const played = playedPoints(report.points);
  const lineOf = (key, select) => tally(select(played, key), isWonBy(key));
  const lines = SITUATIONS.map(({ key, select }) => ({ key, me: lineOf('me', select), opponent: lineOf('opponent', select) }));
  const tie = { key: 'tieBreaks', me: tieBreaks(report, 'me'), opponent: tieBreaks(report, 'opponent') };
  return [...lines, tie].filter((line) => line.me.of + line.opponent.of > 0);
}
