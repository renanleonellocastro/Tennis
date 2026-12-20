// Finding the match inside an activity and refusing a setup this version cannot read.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMATS } from '../js/export/rules.js';
import { configOf, readMatch } from '../js/export/match_reader.js';
import { decodeSetup } from '../js/export/layout.js';
import { activityOf, matchSource } from './helpers/activities.js';
import { exportErrorWithCode } from './helpers/export_errors.js';
import { packSetup } from './helpers/match_script.js';

const NEWER_VERSION = 2;
const ONE_SET = 2;

test('an activity without a match setup holds no match', () => {
  assert.equal(readMatch(activityOf()), null);
});

test('the match replays the point log of the activity', () => {
  assert.equal(readMatch(matchSource('match.fit', 'mmmm').activity).replay.rows.length, 4);
});

test('a setup written by another version of the format is refused', () => {
  const setup = decodeSetup(packSetup({ version: NEWER_VERSION }));
  assert.throws(() => configOf(setup), exportErrorWithCode('version'));
});

test('a match format this version does not know is refused', () => {
  const setup = decodeSetup(packSetup({ matchFormat: FORMATS.length }));
  assert.throws(() => configOf(setup), exportErrorWithCode('format'));
});

test('a known format gives the rules of that format', () => {
  assert.equal(configOf(decodeSetup(packSetup({ matchFormat: ONE_SET }))).rules, FORMATS[ONE_SET]);
});
