// Who did better on each metric, and which strengths and weaknesses that makes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { METRICS, advantage, betterPlayer, measure, otherPlayer, shownMetrics, verdicts } from '../js/report/metrics.js';

const FIELDS = [
  'service_points', 'first_serves_in', 'first_serve_points_won', 'second_serve_points_won', 'double_faults',
  'service_games_played', 'service_games_won', 'break_point_chances', 'break_points_won', 'points_won', 'longest_run',
  'winners', 'aces', 'errors_net', 'errors_out', 'second_serve_points', 'return_games_played', 'return_games_won',
  'break_points_faced', 'break_points_saved',
];

function player(values = {}) {
  return { ...Object.fromEntries(FIELDS.map((field) => [field, 0])), ...values };
}

function statistics(me, opponent) {
  return { me: player(me), opponent: player(opponent) };
}

function metric(key) {
  return METRICS.find((candidate) => candidate.key === key);
}

function keysOf(items) {
  return items.map((item) => item.key);
}

test('the other player of each side', () => {
  assert.equal(otherPlayer('me'), 'opponent');
  assert.equal(otherPlayer('opponent'), 'me');
});

test('a rate keeps its parts, and is unknown when there was nothing to divide', () => {
  const both = statistics({ first_serves_in: 3, service_points: 4 }, {});
  assert.deepEqual(measure(metric('firstServeIn'), both, 'me'), { count: 3, of: 4, isRatio: true, value: 0.75 });
  assert.equal(measure(metric('firstServeIn'), both, 'opponent').value, null);
  assert.deepEqual(measure(metric('aces'), both, 'me'), { count: 0, isRatio: false, value: 0 });
});

test('fewer is better for errors, more is better for points, and a tie has no better player', () => {
  const both = statistics({ errors_net: 2, points_won: 5 }, { errors_net: 4, points_won: 5 });
  const better = (key) => betterPlayer(metric(key), measure(metric(key), both, 'me'), measure(metric(key), both, 'opponent'));
  assert.equal(better('errorsNet'), 'me');
  assert.equal(better('pointsWon'), null);
  assert.equal(betterPlayer(metric('aces'), { value: 1 }, { value: 3 }), 'opponent');
  assert.equal(betterPlayer(metric('firstServeIn'), { value: null }, { value: 1 }), null);
});

test('an advantage is relative for counts, a plain difference for rates, and nothing for tiny samples', () => {
  const count = (mine, theirs) => advantage(metric('aces'), { value: mine, isRatio: false }, { value: theirs, isRatio: false });
  assert.equal(count(2, 1), null);
  assert.equal(count(4, 2), 0.5);
  const rate = (mine, theirs, of) => advantage(metric('firstServeIn'), { value: mine, of, isRatio: true }, { value: theirs, of, isRatio: true });
  assert.equal(rate(0.75, 0.5, 4), 0.25);
  assert.equal(rate(1, 0, 2), null);
  assert.equal(rate(null, 0, 4), null);
  assert.equal(advantage(metric('doubleFaults'), { value: 2, isRatio: false }, { value: 4, isRatio: false }), 0.5);
});

test('how points ended shows only at the detailed level', () => {
  assert.ok(shownMetrics(true).some((item) => item.key === 'winners'));
  assert.ok(!shownMetrics(false).some((item) => item.detailed));
});

test('clear differences become strengths of one player and weaknesses of the other', () => {
  const both = statistics({ points_won: 20, winners: 10, errors_net: 2 }, { points_won: 10, winners: 2, errors_net: 6 });
  const mine = verdicts(both, 'me', true);
  const theirs = verdicts(both, 'opponent', true);
  assert.deepEqual(keysOf(mine.strengths), ['moreWinners', 'winners', 'errorsNet', 'pointsWon']);
  assert.deepEqual(keysOf(theirs.weaknesses), ['moreErrors', 'winners', 'errorsNet', 'pointsWon']);
});

test('many more errors than winning shots is a weakness, only at the detailed level', () => {
  const both = statistics({ errors_out: 7, winners: 2 }, { errors_out: 7, winners: 2 });
  assert.deepEqual(keysOf(verdicts(both, 'me', true).weaknesses), ['moreErrors']);
  assert.deepEqual(keysOf(verdicts(both, 'me', false).weaknesses), []);
});

test('errors at the level of the other player fill in when there are few strengths', () => {
  const both = statistics({ errors_out: 5 }, { errors_out: 5 });
  assert.deepEqual(keysOf(verdicts(both, 'me', true).strengths), ['errorsOut']);
  assert.equal(verdicts(both, 'me', true).strengths[0].tone, 'even');
});

test('a steady first serve is a strength even when the other served as well', () => {
  const both = statistics({ first_serves_in: 10, service_points: 10 }, { first_serves_in: 10, service_points: 10 });
  assert.deepEqual(keysOf(verdicts(both, 'me', false).strengths), ['firstServeIn']);
});

test('a rare break is a strength and a rare lost serve a weakness', () => {
  const both = statistics(
    { break_points_won: 1, break_point_chances: 3, service_games_played: 4, service_games_won: 3 },
    { service_games_played: 4, service_games_won: 3 },
  );
  const found = verdicts(both, 'me', false);
  assert.ok(keysOf(found.strengths).includes('brokeServe'));
  assert.ok(keysOf(found.weaknesses).includes('lostServe'));
});
