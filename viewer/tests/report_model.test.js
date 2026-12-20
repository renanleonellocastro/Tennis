// The report replays the packed entries of a snapshot and finds the same numbers as the converter.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportFiles } from '../js/export/exporter.js';
import { ExportError } from '../js/export/export_error.js';
import { SETUP_FORMAT, SETUP_VERSION, clearBits } from '../js/export/layout.js';
import { buildReport } from '../js/report/model.js';
import { fixtureFiles, fixtureReport, fixtureSnapshot } from './helpers/reports.js';

const UNKNOWN_FORMAT = 7;

test('the statistics of a replayed snapshot equal the ones of the converter', () => {
  for (const name of ['full_match', 'resumed_match', 'detailed_match']) {
    const converted = exportFiles(fixtureFiles(name)).document.match;
    const report = fixtureReport(name);
    assert.deepEqual(report.statistics, converted.statistics);
    assert.equal(report.score.text, converted.score.text);
    assert.deepEqual(report.sets.map((set) => set.games), converted.sets.map((set) => set.games));
  }
});

test('a finished match names its winner and every set with its steps', () => {
  const report = fixtureReport('full_match');
  assert.equal(report.score.winner, 'me');
  assert.equal(report.score.finished, true);
  assert.deepEqual(report.sets.map((set) => set.tieBreakPoints), [[7, 0], null]);
  assert.deepEqual(report.sets.map((set) => set.steps), [900, 500]);
});

test('a match that stopped in the middle keeps its open set and the missing entries', () => {
  const report = fixtureReport('detailed_match');
  assert.equal(report.score.winner, null);
  assert.deepEqual(report.score.currentGames, [2, 1]);
  assert.deepEqual(report.log, { expected: 151, recovered: 149, missing: 2 });
  assert.equal(report.setup.isNoAdvantage, true);
  assert.equal(report.sets[0].steps, null);
});

test('each point says who served, who won and how it ended; a first fault has no winner', () => {
  const report = fixtureReport('detailed_match');
  const fault = report.points.find((point) => point.winner === null);
  const doubleFault = report.points.find((point) => point.isDoubleFault);
  assert.equal(fault.isDoubleFault, false);
  assert.equal(doubleFault.ending, 'none');
  assert.equal(report.points[0].ending, 'ace');
  assert.equal(report.points[0].server, 'me');
});

test('every game knows when it ended on the wall clock of the activity', () => {
  const report = fixtureReport('full_match');
  const ends = report.games.map((game) => game.endTime);
  assert.deepEqual(ends, [...ends].sort((first, second) => first - second));
  assert.equal(report.games.length, report.sets.reduce((sum, set) => sum + set.games[0] + set.games[1], 0));
});

test('a practice report adds up its blocks', () => {
  const report = fixtureReport('practice');
  assert.deepEqual(report.totals, { hits: 9, misses: 4, shots: 13, successPercent: 69 });
  assert.equal(report.blocks[0].successPercent, 80);
  assert.equal(report.track.length, 0);
});

test('an activity without heart rate has none in the report', () => {
  const report = buildReport({ ...fixtureSnapshot('practice'), heart: null, hr: [] });
  assert.equal(report.activity.heartRate, null);
});

test('a snapshot of a format this version does not know is refused as the converter refuses it', () => {
  const snapshot = fixtureSnapshot('full_match');
  const setup = clearBits(SETUP_FORMAT, snapshot.setup) | (UNKNOWN_FORMAT << SETUP_FORMAT.shift);
  assert.throws(() => buildReport({ ...snapshot, setup }), (error) => error instanceof ExportError && error.code === 'format');
  assert.throws(() => buildReport({ ...snapshot, setup: clearBits(SETUP_VERSION, snapshot.setup) }), ExportError);
});
