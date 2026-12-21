// Reading the files inside a zip archive, as Garmin Connect "Export original" makes it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_ENTRY_BYTES, readZip } from '../js/files/zip.js';
import { exportErrorWithCode } from './helpers/export_errors.js';
import { deflatedEntry, storedEntry, zipArchive } from './helpers/zip_writer.js';

const CONTENT = new TextEncoder().encode('the bytes of an activity file, repeated, repeated, repeated');
const UNKNOWN_METHOD = 12;
const LOCAL_SIGNATURE_OFFSET = 0;

const everyName = () => true;

function bytesByName(files) {
  return Object.fromEntries(files.map((file) => [file.name, [...file.bytes]]));
}

test('a stored entry reads as its bytes', async () => {
  const files = await readZip('a.zip', zipArchive([storedEntry('a.fit', CONTENT)]), everyName);
  assert.deepEqual(bytesByName(files), { 'a.fit': [...CONTENT] });
});

test('a deflated entry reads as its inflated bytes', async () => {
  const files = await readZip('a.zip', zipArchive([await deflatedEntry('a.fit', CONTENT)]), everyName);
  assert.deepEqual(bytesByName(files), { 'a.fit': [...CONTENT] });
});

test('only the entries the filter wants are read', async () => {
  const archive = zipArchive([storedEntry('a.fit', CONTENT), storedEntry('notes.txt', CONTENT)]);
  const files = await readZip('a.zip', archive, (name) => name.endsWith('.fit'));
  assert.deepEqual(files.map((file) => file.name), ['a.fit']);
});

test('an entry inside a folder is named without the folder', async () => {
  const files = await readZip('a.zip', zipArchive([storedEntry('activity/a.fit', CONTENT)]), everyName);
  assert.deepEqual(files.map((file) => file.name), ['a.fit']);
});

test('the end record is found behind an archive comment', async () => {
  const files = await readZip('a.zip', zipArchive([storedEntry('a.fit', CONTENT)], 'made by a watch'), everyName);
  assert.equal(files.length, 1);
});

test('bytes without an end record are refused as unreadable', async () => {
  await assert.rejects(readZip('a.zip', CONTENT, everyName), exportErrorWithCode('unreadable'));
});

test('an entry of an unknown compression method is refused as unreadable', async () => {
  const archive = zipArchive([{ ...storedEntry('a.fit', CONTENT), method: UNKNOWN_METHOD }]);
  await assert.rejects(readZip('a.zip', archive, everyName), exportErrorWithCode('unreadable'));
});

test('an entry whose local header is missing is refused as unreadable', async () => {
  const archive = zipArchive([storedEntry('a.fit', CONTENT)]);
  archive[LOCAL_SIGNATURE_OFFSET] = 0;
  await assert.rejects(readZip('a.zip', archive, everyName), exportErrorWithCode('unreadable'));
});

test('an entry that inflates past the largest activity file is refused as unreadable, a zip bomb', async () => {
  const bomb = await deflatedEntry('a.fit', new Uint8Array(MAX_ENTRY_BYTES + 1));
  await assert.rejects(readZip('a.zip', zipArchive([bomb]), everyName), exportErrorWithCode('unreadable'));
});
