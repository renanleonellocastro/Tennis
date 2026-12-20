// The statistics the report derives from the points: serve and return, big points, turns of the games, runs,
// errors, pace, movement and heart rate, on small hand made matches and on the fixtures.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clutchLines } from '../js/report/clutch.js';
import { errorOf, errorsByRole, errorsBySet } from '../js/report/errors.js';
import { gameTurns, loveGames, regularGames } from '../js/report/game_story.js';
import { heartPeak, heartSplits } from '../js/report/heart.js';
import { setMotion, zonesByRole } from '../js/report/movement.js';
import { aheadShare, biggestRecovery, longestGameRun, runFacts } from '../js/report/runs.js';
import { rhythmFacts } from '../js/report/rhythm.js';
import { pointsByRole } from '../js/report/serve_return.js';
import { hasPlayedPoint, scoreFor, tally } from '../js/report/tally.js';
import { fixtureReport } from './helpers/reports.js';

/** A point of the report with plain defaults: a regular game, no stakes, ended without detail. */
function point(winner, overrides = {}) {
  return {
    winner, server: 'me', set: 1, game: 1, score: [0, 0], ending: 'none', isDoubleFault: false, heartRate: null, time: 0,
    isTieBreak: false, isBreakPoint: false, isSetPoint: false, gamePointFor: [], setPointFor: [], ...overrides,
  };
}

/** The points of one game from a script of m and o, with the score before each point. */
function gamePoints(script, place = {}) {
  const score = [0, 0];
  return [...script].map((letter) => {
    const winner = letter === 'm' ? 'me' : 'opponent';
    const before = point(winner, { score: [...score], ...place });
    score[winner === 'me' ? 0 : 1] += 1;
    return before;
  });
}

function game(set, number, server, winner, extra = {}) {
  return { set, game: number, server, winner, isTieBreak: false, durationSeconds: 100, endTime: 100 * number, ...extra };
}

test('a tally keeps its parts and has no rate without items', () => {
  assert.deepEqual(tally([1, 2, 3, 4], (value) => value > 2), { count: 2, of: 4, value: 0.5 });
  assert.equal(tally([], () => true).value, null);
  assert.deepEqual(scoreFor([1, 3], 'opponent'), [3, 1]);
  assert.equal(hasPlayedPoint({ points: [point(null)] }), false);
});

test('points won are split by who served, and first faults are left out', () => {
  const report = { points: [point('me'), point(null), point('opponent'), point('me', { server: 'opponent' })] };
  const mine = pointsByRole(report, 'me');
  assert.deepEqual([mine.total.count, mine.serve.count, mine.serve.of, mine.return.count, mine.return.of], [2, 1, 2, 1, 1]);
  assert.equal(pointsByRole(report, 'opponent').return.count, 1);
});

test('comebacks start two points down and lost leads start at 40-15 or better', () => {
  const points = [...gamePoints('oommmm'), ...gamePoints('mmmooooo'.slice(0, 7), { game: 2 }), ...gamePoints('mmmm', { game: 3 })];
  const games = [game(1, 1, 'me', 'me'), game(1, 2, 'opponent', 'opponent'), game(1, 3, 'me', 'me'), game(1, 4, 'me', 'me', { isTieBreak: true })];
  const report = { points, games };
  assert.equal(regularGames(report).length, 3);
  assert.deepEqual(gameTurns(report, 'me').comebacks, { count: 1, of: 1, value: 1 });
  assert.deepEqual(gameTurns(report, 'me').leadsLost, { count: 1, of: 2, value: 0.5 });
  assert.deepEqual(loveGames(report, 'me').holds, { count: 1, of: 2, value: 0.5 });
  assert.equal(loveGames(report, 'opponent').holds.count, 0);
});

test('big points count the situations each player met, and drop the ones nobody met', () => {
  const points = [
    point('me', { score: [2, 2] }), point('opponent', { score: [3, 3], gamePointFor: ['me', 'opponent'] }),
    point('me', { score: [3, 3], isTieBreak: true, setPointFor: ['me'] }),
  ];
  const games = [game(1, 1, 'me', 'opponent'), game(1, 13, 'me', 'me', { isTieBreak: true })];
  const lines = clutchLines({ points, games });
  assert.deepEqual(lines.map((line) => line.key), ['thirtyAll', 'deuce', 'gamePoints', 'setPoints', 'tieBreaks']);
  assert.equal(lines[1].opponent.count, 1);
  assert.deepEqual(lines[3].opponent, { count: 0, of: 0, value: null });
  assert.equal(lines[4].me.count, 1);
  assert.deepEqual(clutchLines({ points: [point('me')], games: [] }), []);
});

test('runs count games in a row, comebacks up to level and the share of points ahead', () => {
  const games = ['me', 'me', 'opponent', 'me', 'me', 'me'].map((winner, index) => game(1, index + 1, 'me', winner));
  assert.equal(longestGameRun(games, 'me'), 3);
  const points = ['opponent', 'opponent', 'opponent', 'me', 'me', 'me', 'me', 'me'].map((winner) => point(winner));
  assert.equal(biggestRecovery(points, 'me'), 3);
  assert.equal(biggestRecovery(points, 'opponent'), 0);
  assert.equal(aheadShare(points, 'opponent'), 5 / 8);
  assert.equal(aheadShare([], 'me'), 0);
  assert.deepEqual(Object.keys(runFacts(fixtureReport('full_match'), 'me')), ['points', 'games', 'recovery', 'ahead']);
});

test('an error belongs to the player who lost the point in the net, out or with a double fault', () => {
  assert.equal(errorOf(point('opponent', { ending: 'error_net' }), 'me'), 'net');
  assert.equal(errorOf(point('opponent', { isDoubleFault: true }), 'me'), 'doubleFault');
  assert.equal(errorOf(point('opponent', { ending: 'winner' }), 'me'), null);
  assert.equal(errorOf(point('me', { ending: 'error_out' }), 'me'), null);
  const report = { points: [point('opponent', { ending: 'error_out' }), point('opponent', { server: 'opponent', set: 2, ending: 'error_net' }), point(null)] };
  assert.deepEqual(errorsByRole(report, 'me').return, { count: 1, of: 1, value: 1 });
  assert.deepEqual(errorsBySet(report, 'me'), [
    { number: 1, net: 0, out: 1, doubleFault: 0, total: 1, points: 1 },
    { number: 2, net: 1, out: 0, doubleFault: 0, total: 1, points: 1 },
  ]);
});

test('the pace leaves out the first game of a later set, which holds the rest between sets', () => {
  const report = { sets: [{ number: 1, durationSeconds: 900 }], statistics: { average_seconds_between_points: 30 }, games: [
    game(1, 1, 'me', 'me', { durationSeconds: 200 }), game(1, 2, 'me', 'me', { durationSeconds: 400 }), game(2, 1, 'me', 'me', { durationSeconds: 900 }),
  ] };
  const facts = rhythmFacts(report);
  assert.equal(facts.averageGame, 300);
  assert.equal(facts.longestGame.game, 2);
  assert.deepEqual(facts.sets, [{ number: 1, seconds: 900 }]);
  assert.equal(rhythmFacts({ ...report, games: [report.games[2]] }), null);
});

test('the movement of each set needs the steps of the watch', () => {
  const sets = [{ number: 1, games: [6, 2], steps: 800, distanceM: 500 }, { number: 2, games: [0, 0], steps: 10, distanceM: 5 }];
  assert.deepEqual(setMotion({ sets }), [{ number: 1, steps: 800, distanceM: 500, stepsPerGame: 100 }]);
  assert.equal(setMotion({ sets: [{ number: 1, games: [6, 0], steps: null, distanceM: null }] }), null);
});

test('positions split by who served need GPS while serving and while returning', () => {
  const games = [game(1, 1, 'me', 'me', { endTime: 10 }), game(1, 2, 'opponent', 'me', { endTime: 20 }), game(1, 3, 'me', 'me', { endTime: 30, isTieBreak: true })];
  const track = [{ time: 5, across: 0, along: -9 }, { time: 15, across: 0, along: -2 }, { time: 25, across: 0, along: -9 }, { time: 40, across: 0, along: -9 }];
  const zones = zonesByRole({ games, track });
  assert.equal(zones.serve.find((item) => item.zone === 'backCourt').share, 1);
  assert.equal(zones.return.find((item) => item.zone === 'nearNet').share, 1);
  assert.equal(zonesByRole({ games, track: track.slice(0, 1) }), null);
  assert.equal(zonesByRole({ games: [], track }), null);
  assert.equal(zonesByRole({ games, track: [] }), null);
});

test('heart rate splits need three rated points on each side, and the peak knows its game', () => {
  const rated = (winner, rate, overrides) => point(winner, { heartRate: rate, ...overrides });
  const points = [rated('me', 150), rated('me', 150), rated('me', 150), rated('opponent', 120, { server: 'opponent' }), rated('opponent', 120), rated('opponent', 120)];
  assert.deepEqual(heartSplits({ points }).map((split) => [split.key, ...split.values]), [['result', 150, 120]]);
  const games = [game(1, 1, 'me', 'me', { endTime: 50 })];
  assert.equal(heartPeak({ heart: [{ time: 10, rate: 140 }, { time: 40, rate: 160 }], games }).game.game, 1);
  assert.equal(heartPeak({ heart: [{ time: 60, rate: 170 }], games }).game, null);
  assert.equal(heartPeak({ heart: [{ time: 60, rate: 170 }], games: [] }).game, null);
});

test('every point of a replayed match knows the score of its game and who held a game point', () => {
  const { points } = fixtureReport('full_match');
  assert.deepEqual(points[0].score, [0, 0]);
  assert.ok(points.some((item) => item.gamePointFor.length > 0));
  assert.ok(points.some((item) => item.setPointFor.includes('me')));
  assert.ok(points.some((item) => item.isTieBreak));
});
