// An activity as the export reads it: records, laps and the session that speaks for the file.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeActivity, readActivity } from '../js/fit/activity.js';
import { RECORD, SESSION } from '../js/fit/profile.js';
import { dataRecord, definitionRecord, fitFile } from './helpers/fit_writer.js';

const UINT8 = 0x02;
const HEART_RATE_FIELD = 3;
const NUM_LAPS_FIELD = 26;
const LOCAL = 0;
const HEART_RATE = 120;
const FIRST_LAPS = 2;
const SECOND_LAPS = 3;

function oneFieldMessages(globalNumber, fieldNumber, values) {
  const definition = definitionRecord({ local: LOCAL, globalNumber, fields: [[fieldNumber, 1, UINT8]] });
  return [definition, ...values.map((value) => dataRecord(LOCAL, [value]))];
}

test('a file without a session reads as an empty one', () => {
  const activity = readActivity(fitFile(oneFieldMessages(RECORD, HEART_RATE_FIELD, [HEART_RATE])));
  assert.deepEqual(activity.session, { native: {}, developer: {} });
});

test('the records of the file are the records of the activity', () => {
  const activity = readActivity(fitFile(oneFieldMessages(RECORD, HEART_RATE_FIELD, [HEART_RATE])));
  assert.deepEqual(activity.records, [{ native: { heart_rate: HEART_RATE }, developer: {} }]);
});

test('the first session speaks for the activity', () => {
  const activity = readActivity(fitFile(oneFieldMessages(SESSION, NUM_LAPS_FIELD, [FIRST_LAPS, SECOND_LAPS])));
  assert.equal(activity.session.native.num_laps, FIRST_LAPS);
});

test('an activity made from lists keeps every session', () => {
  const sessions = [{ native: {}, developer: {} }];
  assert.equal(makeActivity([], [], sessions).sessions, sessions);
});
