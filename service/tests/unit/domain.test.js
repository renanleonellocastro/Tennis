// The rules of the service that need no database and no network.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSnapshot } from '../../src/adapters/fit/snapshot_reader.js';
import { daysAfter, isoOf, minutesAfter } from '../../src/domain/clock_time.js';
import { compareMatches } from '../../src/domain/comparison.js';
import { hasHealthData, withoutHealthData } from '../../src/domain/health_data.js';
import { isFiltering, parseHistoryFilter } from '../../src/domain/history_filter.js';
import { summarize } from '../../src/domain/match_summary.js';
import { MATCH_METRICS, metricsOfKind, PRACTICE_METRICS } from '../../src/domain/metric_catalog.js';
import { displayName, normalizedEmail, opponentName } from '../../src/domain/person_fields.js';
import { hasAcceptedTerms, hasHealthConsent, TERMS_VERSION } from '../../src/domain/terms.js';
import { trendOf } from '../../src/domain/trend.js';
import { ValidationError } from '../../src/domain/validation_error.js';
import { fixture } from '../helpers/web_client.js';

const snapshotOf = async (...names) => readSnapshot(await Promise.all(names.map(fixture)));
const withCode = (code) => (error) => error instanceof ValidationError && error.code === code;

test('times are ISO text in UTC and move by minutes and days', () => {
  const start = new Date('2026-12-21T12:00:00Z');
  assert.equal(isoOf(minutesAfter(start, 15)), '2026-12-21T12:15:00.000Z');
  assert.equal(isoOf(daysAfter(start, 30)), '2027-01-20T12:00:00.000Z');
});

test('a match with heart rate and GPS loses every trace of both without the consent', async () => {
  const snapshot = await snapshotOf('match_1.fit');
  assert.equal(hasHealthData(snapshot), true);
  const stripped = withoutHealthData(snapshot);
  assert.equal(hasHealthData(stripped), false);
  assert.deepEqual([stripped.hr, stripped.heart, stripped.track], [[], null, null]);
  assert.equal(stripped.entries.length, snapshot.entries.length);
  assert.deepEqual(summarize(stripped).metrics, summarize(snapshot).metrics);
});

test('a practice has no point log, so only its series are stripped', async () => {
  const stripped = withoutHealthData(await snapshotOf('practice.fit'));
  assert.equal(stripped.entries, undefined);
  assert.equal(hasHealthData(stripped), false);
});

test('a point heart rate alone counts as health data', async () => {
  const snapshot = await snapshotOf('match_1.fit');
  assert.equal(hasHealthData({ ...snapshot, hr: [], heart: null, track: null }), true);
});

test('the summary of a match holds its result, score and the metrics of the watch owner', async () => {
  const summary = summarize(await snapshotOf('match_1.fit'));
  assert.equal(summary.kind, 'match');
  assert.equal(summary.result, 'lost');
  assert.equal(summary.score, '2-6 3-6');
  assert.deepEqual(Object.keys(summary.metrics).sort(), MATCH_METRICS.map((metric) => metric.key).sort());
  assert.equal(summarize(await snapshotOf('match_2.fit')).result, 'won');
});

test('a match stopped before its end is open, and an empty share stays unknown', async () => {
  const snapshot = await snapshotOf('match_1.fit');
  const open = summarize({ ...snapshot, entries: snapshot.entries.slice(0, 1), outs: snapshot.outs.slice(0, 1), times: snapshot.times.slice(0, 1) });
  assert.equal(open.result, 'open');
  assert.equal(open.metrics.breakPointsConverted, null);
});

test('the summary of a practice holds its success rate and shots', async () => {
  const summary = summarize(await snapshotOf('practice.fit'));
  assert.deepEqual([summary.kind, summary.result, summary.score], ['practice', 'practice', '']);
  assert.deepEqual(summary.metrics, { success: 73, shots: 41, minutes: 2 });
});

test('the metrics of a kind', () => {
  assert.equal(metricsOfKind('practice'), PRACTICE_METRICS);
  assert.equal(metricsOfKind('match'), MATCH_METRICS);
});

const entry = (playedAt, value, kind = 'match') => ({ kind, playedAt, summary: { metrics: { pointsWon: value } } });

test('a trend runs oldest first and leaves out practices and matches without the value', () => {
  const entries = [entry('2026-12-03', 60), entry('2026-12-01', 40), entry('2026-12-02', null), entry('2026-12-04', 1, 'practice'), { kind: 'match', playedAt: '2026-12-05', summary: { metrics: {} } }];
  assert.deepEqual(trendOf(entries, 'pointsWon'), [{ playedAt: '2026-12-01', value: 40 }, { playedAt: '2026-12-03', value: 60 }]);
  assert.equal(trendOf([entry('2026-12-01', 40)], 'pointsWon'), null);
});

const compared = (kind, metrics) => ({ kind, summary: { metrics } });

test('a comparison marks the best value of each row, the lowest where fewer is better', () => {
  const rows = compareMatches([compared('match', { pointsWon: 40, doubleFaults: 5 }), compared('match', { pointsWon: 60, doubleFaults: 2 })]);
  const byKey = Object.fromEntries(rows.map((row) => [row.metric.key, row]));
  assert.deepEqual(byKey.pointsWon.best, [1]);
  assert.deepEqual(byKey.doubleFaults.best, [1]);
  assert.deepEqual(byKey.aces.values, [null, null]);
  assert.deepEqual(byKey.aces.best, []);
});

test('equal values have no best, and practices compare their own metrics', () => {
  const rows = compareMatches([compared('practice', { success: 50 }), compared('practice', { success: 50 })]);
  assert.deepEqual(rows.map((row) => row.metric.key), PRACTICE_METRICS.map((metric) => metric.key));
  assert.deepEqual(rows[0].best, []);
  assert.equal(compareMatches([compared('practice', {}), compared('match', {})]).length, MATCH_METRICS.length);
});

test('the history filter keeps only well formed values', () => {
  const filter = parseHistoryFilter(new URLSearchParams('from=2026-12-01&to=2026-13-45&kind=match&result=bad&opponent=  Bia  '));
  assert.deepEqual({ ...filter }, { from: '2026-12-01', to: '', kind: 'match', result: '', opponent: 'Bia' });
  assert.equal(isFiltering(filter), true);
  assert.equal(isFiltering(parseHistoryFilter(new URLSearchParams())), false);
  assert.equal(parseHistoryFilter(new URLSearchParams('result=won&to=2026-12-31')).result, 'won');
});

test('an email is trimmed and lower cased, and a malformed one refused', () => {
  assert.equal(normalizedEmail('  Ana@Example.COM '), 'ana@example.com');
  assert.throws(() => normalizedEmail('not an email'), withCode('badEmail'));
  assert.throws(() => normalizedEmail(undefined), withCode('badEmail'));
  assert.throws(() => normalizedEmail(`${'a'.repeat(250)}@b.co`), withCode('badEmail'));
});

test('a display name is required and short, an opponent name optional', () => {
  assert.equal(displayName('  Ana   Paula '), 'Ana Paula');
  assert.throws(() => displayName(' '), withCode('badName'));
  assert.throws(() => displayName(null), withCode('badName'));
  assert.throws(() => displayName('a'.repeat(41)), withCode('badName'));
  assert.equal(opponentName(null), '');
  assert.equal(opponentName(` Bia  ${'x'.repeat(60)}`).length, 40);
});

test('the terms in force and the health consent of a person', () => {
  assert.equal(hasAcceptedTerms({ termsVersion: TERMS_VERSION }), true);
  assert.equal(hasAcceptedTerms({ termsVersion: '2020-01-01' }), false);
  assert.equal(hasHealthConsent({ healthConsentAt: null }), false);
  assert.equal(hasHealthConsent({ healthConsentAt: '2026-12-21' }), true);
});

test('a validation error carries its details', () => {
  assert.deepEqual(new ValidationError('x', { file: 'a' }).details, { file: 'a' });
  assert.deepEqual(new ValidationError('x').details, {});
});
