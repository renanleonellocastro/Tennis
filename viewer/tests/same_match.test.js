// Files are joined only when they are parts of one match (mirrors tools/tests/test_multi_file.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requireSameMatch } from '../js/export/same_match.js';
import { MATCH_SECONDS, matchSource, otherAppSource } from './helpers/activities.js';
import { exportErrorWithCode } from './helpers/export_errors.js';
import { packSetup } from './helpers/match_script.js';

const LATER_START = 200;
const OVERLAPPING_START = 50;
const CLAY = 1;
const FRIENDLY = 2;
const HOLD = 'mmmm';

test('one file alone is never compared', () => {
  assert.doesNotThrow(() => requireSameMatch([otherAppSource('run.fit')]));
});

test('a file that is not a Tennis match is not joined', () => {
  const sources = [matchSource('match.fit', HOLD), otherAppSource('run.fit', LATER_START)];
  assert.throws(() => requireSameMatch(sources), exportErrorWithCode('notMatch'));
});

test('files with different match settings are not joined', () => {
  const other = matchSource('other.fit', HOLD, { start: LATER_START, setup: packSetup({ isNoAdvantage: true }) });
  assert.throws(() => requireSameMatch([matchSource('match.fit', HOLD), other]), exportErrorWithCode('settings'));
});

test('a part saved without tags joins the part saved with them', () => {
  const tagged = matchSource('b.fit', 'mmmmoo', { start: LATER_START, setup: packSetup({ surface: CLAY, kind: FRIENDLY }) });
  assert.doesNotThrow(() => requireSameMatch([matchSource('a.fit', HOLD), tagged]));
});

test('a file that starts before the one before it ends is not joined', () => {
  const during = matchSource('during.fit', HOLD, { start: OVERLAPPING_START });
  assert.throws(() => requireSameMatch([matchSource('early.fit', HOLD), during]), exportErrorWithCode('overlap'));
});

test('a file that starts with the one before it is not joined', () => {
  const twin = matchSource('twin.fit', HOLD);
  assert.throws(() => requireSameMatch([matchSource('early.fit', HOLD), twin]), exportErrorWithCode('overlap'));
});

test('a later file with a point log of its own is not joined', () => {
  const other = matchSource('other.fit', 'oooo', { start: LATER_START });
  assert.throws(() => requireSameMatch([matchSource('match.fit', HOLD), other]), exportErrorWithCode('logBreak'));
});

test('a file that starts right when the one before it ends is joined', () => {
  const next = matchSource('next.fit', HOLD, { start: MATCH_SECONDS });
  assert.doesNotThrow(() => requireSameMatch([matchSource('first.fit', HOLD), next]));
});
