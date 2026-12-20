// Replaying a point log as the watch engine does (mirrors tools/tests/test_replay.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeSlot } from '../js/export/layout.js';
import { replay } from '../js/export/replay.js';
import { config, triplesOf } from './helpers/match_script.js';

const ONE_SET = 2;
const SET_FOR_ME = 'mmmm'.repeat(6);

test('entries after the point that ends the match are left out', () => {
  const slots = triplesOf(`${SET_FOR_ME}mm`, config(ONE_SET)).map((triple) => decodeSlot(...triple));
  assert.equal(replay(config(ONE_SET), slots).rows.length, SET_FOR_ME.length);
});
