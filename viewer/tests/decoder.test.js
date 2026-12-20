// The FIT decoder on files crafted byte by byte: what it keeps, how it reads each kind of field and what it refuses.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeFit } from '../js/fit/decoder.js';
import { FitError } from '../js/fit/fit_error.js';
import { FIT_EPOCH_SECONDS, LAP, RECORD, SESSION } from '../js/fit/profile.js';
import {
  BIG_ENDIAN, COMPRESSED_TIMESTAMP_FLAG, HEADER_WITHOUT_CRC, chainedFiles, dataRecord, definitionRecord, developerDataId,
  fieldDescription, fieldDescriptionDefinition, fitFile, textBytes, unsignedBytes, withByte,
} from './helpers/fit_writer.js';

const UINT8 = 0x02;
const UINT16 = 0x84;
const UINT32 = 0x86;
const UINT64 = 0x8f;
const STRING = 0x07;
const BYTE = 0x0d;
const UNKNOWN_BASE_TYPE = 0x1f;
const NO_UINT8 = 0xff;
const NO_BYTE = 0xff;

const FILE_ID = 0;
const HEART_RATE_FIELD = 3;
const TIMESTAMP_FIELD = 253;
const START_TIME_FIELD = 2;
const SPORT_FIELD = 5;
const LAP_SPORT_FIELD = 25;
const ELAPSED_FIELD = 7;
const UNNAMED_FIELD = 99;
const TENNIS_CODE = 8;
const UNNAMED_SPORT_CODE = 200;

const RECORD_LOCAL = 0;
const DEVELOPER_ID_LOCAL = 1;
const DESCRIPTION_LOCAL = 2;
const UNDEFINED_LOCAL = 9;
const DEVELOPER_INDEX = 0;
const UNDECLARED_DEVELOPER_INDEX = 5;
const STEPS_NUMBER = 1;
const LABEL_NUMBER = 2;
const STEPS_SIZE = 4;
const LABEL_SIZE = 8;

const HEART_RATE = 120;
const SECOND_HEART_RATE = 130;
const FIT_TIME = 1_000_000;
const ELAPSED_MILLISECONDS = 90_500;
const ELAPSED_SECONDS = 90.5;
const STEPS = 4321;
const OTHER_STEPS = 1234;

const HEADER_SIZE_INDEX = 0;
const SIGNATURE_INDEX = 8;
const NOT_A_HEADER_SIZE = 13;

function recordDefinition(fields) {
  return definitionRecord({ local: RECORD_LOCAL, globalNumber: RECORD, fields });
}

/** A file of record messages, each with only a heart rate. */
function heartRateFile(...rates) {
  const records = rates.map((rate) => dataRecord(RECORD_LOCAL, [rate]));
  return fitFile([recordDefinition([[HEART_RATE_FIELD, 1, UINT8]]), ...records]);
}

/** The native fields of the only `globalNumber` message in a file of one definition and one data record. */
function decodedNative(globalNumber, fields, ...fieldBytes) {
  const definition = definitionRecord({ local: RECORD_LOCAL, globalNumber, fields });
  const messages = decodeFit(fitFile([definition, dataRecord(RECORD_LOCAL, ...fieldBytes)]))[globalNumber];
  return messages[0].native;
}

function decodedRecord(fields, ...fieldBytes) {
  return decodedNative(RECORD, fields, ...fieldBytes);
}

function heartRates(bytes) {
  return decodeFit(bytes)[RECORD].map((record) => record.native.heart_rate);
}

test('a record message carries its native fields by profile name', () => {
  assert.deepEqual(decodeFit(heartRateFile(HEART_RATE))[RECORD], [{ native: { heart_rate: HEART_RATE }, developer: {} }]);
});

test('a file without sessions or laps gives empty lists for them', () => {
  const messages = decodeFit(heartRateFile(HEART_RATE));
  assert.deepEqual([messages[SESSION], messages[LAP]], [[], []]);
});

test('a time field counts seconds from the Unix epoch', () => {
  const native = decodedNative(SESSION, [[START_TIME_FIELD, 4, UINT32]], unsignedBytes(FIT_TIME, 4));
  assert.equal(native.start_time, FIT_TIME + FIT_EPOCH_SECONDS);
});

test('a sport reads as its profile name', () => {
  assert.equal(decodedNative(SESSION, [[SPORT_FIELD, 1, UINT8]], [TENNIS_CODE]).sport, 'tennis');
});

test('a sport the profile does not name keeps its code', () => {
  assert.equal(decodedNative(LAP, [[LAP_SPORT_FIELD, 1, UINT8]], [UNNAMED_SPORT_CODE]).sport, UNNAMED_SPORT_CODE);
});

test('a scaled field reads as its real value', () => {
  const native = decodedNative(SESSION, [[ELAPSED_FIELD, 4, UINT32]], unsignedBytes(ELAPSED_MILLISECONDS, 4));
  assert.equal(native.total_elapsed_time, ELAPSED_SECONDS);
});

test('a field the profile does not name is dropped', () => {
  assert.deepEqual(decodedRecord([[UNNAMED_FIELD, 1, UINT8]], [HEART_RATE]), {});
});

test('a message the export does not read is skipped', () => {
  const definition = definitionRecord({ local: RECORD_LOCAL, globalNumber: FILE_ID, fields: [[HEART_RATE_FIELD, 1, UINT8]] });
  const messages = decodeFit(fitFile([definition, dataRecord(RECORD_LOCAL, [HEART_RATE])]));
  assert.deepEqual(Object.keys(messages).map(Number), [SESSION, LAP, RECORD]);
});

test('a single value holding the no value marker is dropped', () => {
  assert.deepEqual(decodedRecord([[HEART_RATE_FIELD, 1, UINT8]], [NO_UINT8]), {});
});

test('an array keeps its values and marks the missing ones as null', () => {
  assert.deepEqual(decodedRecord([[HEART_RATE_FIELD, 2, UINT8]], [HEART_RATE, NO_UINT8]).heart_rate, [HEART_RATE, null]);
});

test('an array with no value in any element is dropped', () => {
  assert.deepEqual(decodedRecord([[HEART_RATE_FIELD, 2, UINT8]], [NO_UINT8, NO_UINT8]), {});
});

test('a byte array keeps every raw byte', () => {
  assert.deepEqual(decodedRecord([[HEART_RATE_FIELD, 2, BYTE]], [HEART_RATE, NO_BYTE]).heart_rate, [HEART_RATE, NO_BYTE]);
});

test('a byte array of no value markers only is dropped', () => {
  assert.deepEqual(decodedRecord([[HEART_RATE_FIELD, 2, BYTE]], [NO_BYTE, NO_BYTE]), {});
});

test('a field whose size is not a multiple of its base type reads as single bytes', () => {
  const odd = [1, 2, 3];
  assert.deepEqual(decodedRecord([[HEART_RATE_FIELD, odd.length, UINT16]], odd).heart_rate, odd);
});

test('a 64 bit value reads as a plain number', () => {
  assert.equal(decodedRecord([[HEART_RATE_FIELD, 8, UINT64]], unsignedBytes(HEART_RATE, 8)).heart_rate, HEART_RATE);
});

test('a big endian definition reads its values big endian', () => {
  const definition = definitionRecord({
    local: RECORD_LOCAL, globalNumber: RECORD, fields: [[TIMESTAMP_FIELD, 4, UINT32]], architecture: BIG_ENDIAN,
  });
  const bytes = fitFile([definition, dataRecord(RECORD_LOCAL, unsignedBytes(FIT_TIME, 4, BIG_ENDIAN))]);
  assert.equal(decodeFit(bytes)[RECORD][0].native.timestamp, FIT_TIME + FIT_EPOCH_SECONDS);
});

test('a header without its own CRC is read', () => {
  const records = [recordDefinition([[HEART_RATE_FIELD, 1, UINT8]]), dataRecord(RECORD_LOCAL, [HEART_RATE])];
  assert.deepEqual(heartRates(fitFile(records, HEADER_WITHOUT_CRC)), [HEART_RATE]);
});

test('files chained one after the other are all read', () => {
  const bytes = chainedFiles(heartRateFile(HEART_RATE), heartRateFile(SECOND_HEART_RATE));
  assert.deepEqual(heartRates(bytes), [HEART_RATE, SECOND_HEART_RATE]);
});

test('a file that does not start with a FIT header is refused', () => {
  const bytes = withByte(heartRateFile(HEART_RATE), HEADER_SIZE_INDEX, NOT_A_HEADER_SIZE);
  assert.throws(() => decodeFit(bytes), new FitError('the file does not start with a FIT header'));
});

test('a file without the FIT signature is refused', () => {
  const bytes = withByte(heartRateFile(HEART_RATE), SIGNATURE_INDEX, 'X'.charCodeAt(0));
  assert.throws(() => decodeFit(bytes), new FitError('the file does not carry the FIT signature'));
});

test('a file shorter than its header says is refused', () => {
  const bytes = heartRateFile(HEART_RATE).subarray(0, -1);
  assert.throws(() => decodeFit(bytes), new FitError('the file is shorter than its header says'));
});

test('a file whose CRC does not match its bytes is refused', () => {
  const file = heartRateFile(HEART_RATE);
  const bytes = withByte(file, file.length - 1, file.at(-1) + 1);
  assert.throws(() => decodeFit(bytes), new FitError('CRC error'));
});

test('a definition with an unknown base type is refused', () => {
  const bytes = fitFile([recordDefinition([[HEART_RATE_FIELD, 1, UNKNOWN_BASE_TYPE]])]);
  assert.throws(() => decodeFit(bytes), new FitError('invalid field definition base type'));
});

test('a compressed timestamp message is refused', () => {
  const bytes = fitFile([[COMPRESSED_TIMESTAMP_FLAG, HEART_RATE]]);
  assert.throws(() => decodeFit(bytes), new FitError('compressed timestamp messages are not supported'));
});

test('a data message of a local number never defined is refused', () => {
  const bytes = fitFile([dataRecord(UNDEFINED_LOCAL, [HEART_RATE])]);
  assert.throws(() => decodeFit(bytes), new FitError('invalid local message number'));
});

test('a message cut short by the end of the file is refused', () => {
  const fieldSize = 4;
  const bytes = fitFile([recordDefinition([[HEART_RATE_FIELD, fieldSize, UINT8]]), dataRecord(RECORD_LOCAL, [HEART_RATE])]);
  assert.throws(() => decodeFit(bytes), FitError);
});

const STEPS_DESCRIPTION = { developerIndex: DEVELOPER_INDEX, number: STEPS_NUMBER, baseType: UINT32, name: 'steps' };
const LABEL_DESCRIPTION = { developerIndex: DEVELOPER_INDEX, number: LABEL_NUMBER, baseType: STRING, name: 'label' };

/** A file that announces developer index 0, describes `descriptions` and writes one record with `developerFields`. */
function developerFile(descriptions, developerFields, ...fieldBytes) {
  const definition = definitionRecord({
    local: RECORD_LOCAL, globalNumber: RECORD, fields: [[HEART_RATE_FIELD, 1, UINT8]], developerFields,
  });
  return fitFile([
    developerDataId(DEVELOPER_ID_LOCAL, DEVELOPER_INDEX),
    fieldDescriptionDefinition(DESCRIPTION_LOCAL),
    ...descriptions.map((description) => fieldDescription(DESCRIPTION_LOCAL, description)),
    definition,
    dataRecord(RECORD_LOCAL, [HEART_RATE], ...fieldBytes),
  ]);
}

function developerOfRecord(bytes) {
  return decodeFit(bytes)[RECORD][0].developer;
}

const STEPS_FIELD = [STEPS_NUMBER, STEPS_SIZE, DEVELOPER_INDEX];
const LABEL_FIELD = [LABEL_NUMBER, LABEL_SIZE, DEVELOPER_INDEX];

test('a described developer field reads by its name', () => {
  const bytes = developerFile([STEPS_DESCRIPTION], [STEPS_FIELD], unsignedBytes(STEPS, STEPS_SIZE));
  assert.deepEqual(developerOfRecord(bytes), { steps: STEPS });
});

test('a developer text field reads as text', () => {
  const bytes = developerFile([LABEL_DESCRIPTION], [LABEL_FIELD], textBytes('ace', LABEL_SIZE));
  assert.deepEqual(developerOfRecord(bytes), { label: 'ace' });
});

test('an empty developer text field is dropped', () => {
  const bytes = developerFile([LABEL_DESCRIPTION], [LABEL_FIELD], textBytes('', LABEL_SIZE));
  assert.deepEqual(developerOfRecord(bytes), {});
});

test('a developer array keeps every raw element', () => {
  const pair = [STEPS, OTHER_STEPS];
  const pairField = [STEPS_NUMBER, STEPS_SIZE * pair.length, DEVELOPER_INDEX];
  const bytes = developerFile([STEPS_DESCRIPTION], [pairField], pair.flatMap((steps) => unsignedBytes(steps, STEPS_SIZE)));
  assert.deepEqual(developerOfRecord(bytes), { steps: pair });
});

test('a developer field without a description is stepped over', () => {
  const bytes = developerFile(
    [STEPS_DESCRIPTION], [LABEL_FIELD, STEPS_FIELD], textBytes('ace', LABEL_SIZE), unsignedBytes(STEPS, STEPS_SIZE),
  );
  assert.deepEqual(developerOfRecord(bytes), { steps: STEPS });
});

test('a description of a developer index never announced is ignored', () => {
  const stray = { ...STEPS_DESCRIPTION, developerIndex: UNDECLARED_DEVELOPER_INDEX };
  const strayField = [STEPS_NUMBER, STEPS_SIZE, UNDECLARED_DEVELOPER_INDEX];
  const bytes = developerFile([stray], [strayField], unsignedBytes(STEPS, STEPS_SIZE));
  assert.deepEqual(developerOfRecord(bytes), {});
});

test('the first description of a developer field wins', () => {
  const renamed = { ...STEPS_DESCRIPTION, name: 'renamed' };
  const bytes = developerFile([STEPS_DESCRIPTION, renamed], [STEPS_FIELD], unsignedBytes(STEPS, STEPS_SIZE));
  assert.deepEqual(developerOfRecord(bytes), { steps: STEPS });
});
