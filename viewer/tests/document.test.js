// The activity part of match.json and practice.json (mirrors tools/tennis_export/document.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityDocument, gpsTrack } from '../js/export/document.js';
import { activityOf, message } from './helpers/activities.js';

const LATITUDE = 100;
const LONGITUDE = 200;

test('an activity without heart rate readings has no heart rate summary', () => {
  const activity = activityOf({ records: [message({ position_lat: LATITUDE, position_long: LONGITUDE })] });
  assert.equal(activityDocument(activity).heart_rate, null);
});

test('the heart rate summary rounds the average half to even', () => {
  const records = [message({ heart_rate: 120 }), message({ heart_rate: 121 })];
  assert.deepEqual(activityDocument(activityOf({ records })).heart_rate, { average: 120, max: 121, min: 120, samples: 2 });
});

test('an activity without a session summary has null fields', () => {
  const document = activityDocument(activityOf());
  assert.deepEqual([document.start_time, document.sport, document.steps, document.distance_m], [null, null, null, null]);
});

test('the track keeps only the records with both coordinates', () => {
  const records = [message({ position_lat: LATITUDE }), message({ position_lat: LATITUDE, position_long: LONGITUDE })];
  assert.deepEqual(gpsTrack(records), [[LATITUDE, LONGITUDE]]);
});
