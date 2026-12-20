// The rows of points.csv: one for each point log entry, in the order they were played
// (mirrors tools/tennis_export/points_csv.py). Every cell is text, and a value that does not apply is empty.
import { ENDING_NAMES, nameAt } from './layout.js';
import { Outcome, hasOutcome } from './match_state.js';
import { outSideName } from './out_sides.js';
import { ME, OPPONENT, PLAYER_NAMES } from './rules.js';

const CLOSES = [
  [Outcome.MATCH, 'match'],
  [Outcome.SET, 'set'],
  [Outcome.GAME, 'game'],
];

function kindOf(row) {
  if (!row.isPoint) {
    return 'fault';
  }
  return row.slot.entry.isFault ? 'double_fault' : 'point';
}

/** The largest thing the entry ended: a game, a set or the match. */
function closes(row) {
  return CLOSES.find(([flag]) => hasOutcome(row.outcome, flag))?.[1] ?? '';
}

const flag = (value) => Number(value);

export const POINT_COLUMNS = Object.freeze([
  ['sequence', (row) => row.slot.sequence],
  ['time_s', (row) => row.slot.entry.time],
  ['heart_rate', (row) => row.slot.entry.heartRate],
  ['set', (row) => row.situation.setNumber],
  ['game', (row) => row.situation.gameNumber],
  ['point', (row) => row.situation.pointNumber],
  ['server', (row) => PLAYER_NAMES[row.situation.server]],
  ['serve', (row) => (row.situation.isSecondServe ? 2 : 1)],
  ['kind', kindOf],
  ['winner', (row) => (row.isPoint ? PLAYER_NAMES[row.situation.winner] : '')],
  ['ending', (row) => nameAt(ENDING_NAMES, row.slot.entry.ending)],
  ['out_side', outSideName],
  ['tie_break', (row) => flag(row.situation.isTieBreak)],
  ['break_point', (row) => flag(row.situation.isBreakPoint)],
  ['set_point', (row) => flag(row.situation.isSetPoint)],
  ['match_point', (row) => flag(row.situation.isMatchPoint)],
  ['score_me', (row) => row.score.displayPoints[ME]],
  ['score_opponent', (row) => row.score.displayPoints[OPPONENT]],
  ['games_me', (row) => row.score.games[ME]],
  ['games_opponent', (row) => row.score.games[OPPONENT]],
  ['sets_me', (row) => row.score.sets[ME]],
  ['sets_opponent', (row) => row.score.sets[OPPONENT]],
  ['closes', closes],
]);

function cell(value) {
  return value === null ? '' : String(value);
}

export function pointRows(rows) {
  return rows.map((row) => POINT_COLUMNS.map(([, read]) => cell(read(row))));
}
