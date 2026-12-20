// The facts behind the charts: momentum, heart rate by set and the court positions.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HALF_COURT_LENGTH, ZONES, densityCells, foldedTrack, zoneShares } from '../js/report/court.js';
import { heartFacts, setWindows } from '../js/report/heart.js';
import { gameStarts, momentum, momentumFacts, setStarts } from '../js/report/momentum.js';
import { fixtureReport } from './helpers/reports.js';

function point(winner, set = 1, game = 1) {
  return { winner, set, game };
}

test('momentum moves one step for each point played and skips first faults', () => {
  const series = momentum([point('me'), point(null), point('opponent'), point('opponent', 1, 2)]);
  assert.deepEqual(series.map((item) => [item.index, item.difference]), [[1, 1], [2, 0], [3, -1]]);
  assert.deepEqual(momentumFacts(series), { myBestLead: 1, theirBestLead: 1, final: -1 });
  assert.deepEqual(gameStarts(series).map((item) => item.index), [3]);
});

test('a match without points has no lead and ends level', () => {
  assert.deepEqual(momentumFacts([]), { myBestLead: 0, theirBestLead: 0, final: 0 });
});

test('a new set starts where its first point is', () => {
  const series = momentum([point('me'), point('me', 2, 1), point('me', 2, 1)]);
  assert.deepEqual(setStarts(series).map((item) => item.index), [2]);
  assert.deepEqual(gameStarts(series).map((item) => item.index), [2]);
});

test('heart rate is averaged on the points of each player and inside each set', () => {
  const report = fixtureReport('full_match');
  const windows = setWindows(report.sets, report.points);
  assert.equal(windows[0].from, -Infinity);
  assert.equal(windows[1].from, windows[0].to);
  assert.equal(heartFacts(report).bySet.length, 2);
  assert.equal(heartFacts(report).onMyPoints, null);
  const detailed = heartFacts(fixtureReport('detailed_match'));
  assert.ok(detailed.onMyPoints > 0 && detailed.onTheirPoints > 0);
});

test('each game is turned to the end where the player spent most of it', () => {
  const games = [{ endTime: 10 }, { endTime: 20 }];
  const track = [{ time: 5, across: 1, along: -3 }, { time: 15, across: 2, along: 4 }, { time: 25, across: 3, along: 5 }];
  assert.deepEqual(foldedTrack(track, games).map(({ across, along }) => [across, along]), [[1, -3], [-2, -4], [-3, -5]]);
  assert.deepEqual(foldedTrack(track, []), track);
});

test('the zones split the own half from behind the baseline to the net', () => {
  const along = [-HALF_COURT_LENGTH - 1, -8, -2, 3];
  const shares = zoneShares(along.map((value) => ({ across: 0, along: value })));
  assert.deepEqual(shares.map((item) => item.zone), ZONES);
  assert.ok(shares.every((item) => item.share === 0.25));
  assert.ok(zoneShares([]).every((item) => item.share === 0));
});

test('the density is a set of rectangles, busiest at the level of the most visited place', () => {
  const cells = densityCells([{ across: 0, along: -10 }, { across: 0.2, along: -10 }]);
  assert.ok(cells.length > 0);
  assert.equal(Math.max(...cells.map((cell) => cell.level)), 12);
  assert.deepEqual(densityCells([]), []);
});
