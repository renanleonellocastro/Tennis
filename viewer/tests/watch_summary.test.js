// The summary of the watch reads on its own, with or without a point log next to it
// (mirrors tools/tests/test_watch_summary.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIELD } from '../js/export/layout.js';
import { STAT_NAMES, Stat } from '../js/export/statistics.js';
import { watchSummaryDocument } from '../js/export/watch_summary.js';
import { activityOf, message } from './helpers/activities.js';

const PLAYER_COUNT = 2;
const STATISTICS_COUNT = STAT_NAMES.length * PLAYER_COUNT;
const POINTS_WON_ME = Stat.POINTS_WON * PLAYER_COUNT;
const ACES_OPPONENT = Stat.ACES * PLAYER_COUNT + 1;
const MY_POINTS = 25;
const OPPONENT_ACES = 3;

function summaryOf(session, laps = []) {
  return watchSummaryDocument(activityOf({ session: message({}, session), laps: laps.map((lap) => message({}, lap)) }));
}

function countsWith(values) {
  return Array.from({ length: STATISTICS_COUNT }, (_, index) => values[index] ?? 0);
}

test('the final score is the one the watch stored', () => {
  assert.equal(summaryOf({ [FIELD.finalScore]: '6-1' }).final_score, '6-1');
});

test('the stored counters are named for each player', () => {
  const counts = countsWith({ [POINTS_WON_ME]: MY_POINTS, [ACES_OPPONENT]: OPPONENT_ACES });
  const { me, opponent } = summaryOf({ [FIELD.statistics]: counts }).statistics;
  assert.deepEqual([me.points_won, opponent.points_won, me.aces, opponent.aces], [MY_POINTS, 0, 0, OPPONENT_ACES]);
});

test('counters of another size are not guessed', () => {
  assert.equal(summaryOf({ [FIELD.statistics]: [1, 2, 3] }).statistics, null);
});

test('missing counters and score read as null', () => {
  assert.deepEqual(summaryOf({}), { final_score: null, statistics: null, set_scores: [] });
});

test('each lap gives the score of its set', () => {
  const laps = [{ [FIELD.setScore]: [7, 6, 7, 5] }, { [FIELD.setSteps]: 10 }, { [FIELD.setScore]: [6] }];
  const expected = [{ games: [7, 6], tie_break_points: [7, 5] }, null, null];
  assert.deepEqual(summaryOf({}, laps).set_scores, expected);
});
