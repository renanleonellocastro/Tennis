// The activity files read and put in recording order (mirrors tools/tennis_export/source_files.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endOf, isoText, readSources, sourceDocuments } from '../js/export/source_files.js';
import { RECORD, SESSION } from '../js/fit/profile.js';
import { activityOf, message } from './helpers/activities.js';
import { exportErrorWithCode } from './helpers/export_errors.js';
import { dataRecord, definitionRecord, fitFile, unsignedBytes } from './helpers/fit_writer.js';

const UINT8 = 0x02;
const UINT32 = 0x86;
const START_TIME_FIELD = 2;
const HEART_RATE_FIELD = 3;
const LOCAL = 0;
const EARLY_FIT_TIME = 1000;
const LATE_FIT_TIME = 2000;
const HEART_RATE = 120;
const START = 1_763_373_600;

function sessionFile(name, fitTime) {
  const definition = definitionRecord({ local: LOCAL, globalNumber: SESSION, fields: [[START_TIME_FIELD, 4, UINT32]] });
  return { name, bytes: fitFile([definition, dataRecord(LOCAL, unsignedBytes(fitTime, 4))]) };
}

function sessionlessFile(name) {
  const definition = definitionRecord({ local: LOCAL, globalNumber: RECORD, fields: [[HEART_RATE_FIELD, 1, UINT8]] });
  return { name, bytes: fitFile([definition, dataRecord(LOCAL, [HEART_RATE])]) };
}

test('a file that is not FIT is refused as unreadable', () => {
  const notFit = { name: 'notes.fit', bytes: new TextEncoder().encode('not a fit file') };
  assert.throws(() => readSources([notFit]), exportErrorWithCode('unreadable'));
});

test('one file without a start time is taken as it is', () => {
  assert.deepEqual(readSources([sessionlessFile('bare.fit')]).map((source) => source.name), ['bare.fit']);
});

test('several files are ordered by when they started', () => {
  const sources = readSources([sessionFile('late.fit', LATE_FIT_TIME), sessionFile('early.fit', EARLY_FIT_TIME)]);
  assert.deepEqual(sources.map((source) => source.name), ['early.fit', 'late.fit']);
});

test('a file without a start time cannot be put in order with the others', () => {
  const files = [sessionFile('match.fit', EARLY_FIT_TIME), sessionlessFile('bare.fit')];
  assert.throws(() => readSources(files), exportErrorWithCode('noStart'));
});

test('a file that does not say how long it lasted ends when it starts', () => {
  assert.equal(endOf({ name: 'a.fit', activity: activityOf({ session: message({ start_time: START }) }) }), START);
});

test('a time is written in ISO 8601 as Python writes it', () => {
  assert.equal(isoText(START), '2025-11-17T10:00:00+00:00');
});

test('a file without times is listed with null times', () => {
  const documents = sourceDocuments([{ name: 'a.fit', activity: activityOf() }]);
  assert.deepEqual(documents, [{ file: 'a.fit', start_time: null, elapsed_seconds: null }]);
});
