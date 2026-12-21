// Checking uploads before they are parsed, and parsing them in a worker thread.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExportError } from '../../../viewer/js/export/export_error.js';
import { checkedUploads, MAX_FILE_BYTES, MAX_FILES } from '../../src/adapters/fit/upload_guard.js';
import { readSnapshot } from '../../src/adapters/fit/snapshot_reader.js';
import { replyFor } from '../../src/adapters/fit/worker_reply.js';
import { WorkerSnapshotReader } from '../../src/adapters/fit/worker_snapshot_reader.js';
import { ValidationError } from '../../src/domain/validation_error.js';
import { fixture } from '../helpers/web_client.js';

const fileOf = ({ name, bytes }) => new File([bytes], name);
const withCode = (type, code) => (error) => error instanceof type && error.code === code;
const bogus = (name, text = 'just some text, not an activity') => ({ name, bytes: new TextEncoder().encode(text) });

test('fit and zip files pass with their bytes and a plain name', async () => {
  const files = await checkedUploads([fileOf(await fixture('match_1.fit')), new File([(await fixture('match_4.zip')).bytes], 'folder/match_4.ZIP')]);
  assert.deepEqual(files.map((file) => file.name), ['match_1.fit', 'match_4.ZIP']);
  assert.ok(files[0].bytes instanceof Uint8Array);
});

test('no file, too many files, a big file or bytes that are not FIT nor zip are refused', async () => {
  const fit = fileOf(await fixture('practice.fit'));
  await assert.rejects(checkedUploads([]), withCode(ValidationError, 'noFiles'));
  await assert.rejects(checkedUploads(new Array(MAX_FILES + 1).fill(fit)), withCode(ValidationError, 'tooManyFiles'));
  await assert.rejects(checkedUploads([new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'big.fit')]), withCode(ValidationError, 'fileTooLarge'));
  await assert.rejects(checkedUploads([fileOf(bogus('fake.fit'))]), withCode(ValidationError, 'notFitOrZip'));
  await assert.rejects(checkedUploads([fileOf(bogus('notes.txt'))]), withCode(ValidationError, 'notFitOrZip'));
});

test('the snapshot of a zip is the one of the FIT file inside it', async () => {
  assert.deepEqual(await readSnapshot([await fixture('match_4.zip')]), await readSnapshot([await fixture('match_4.fit')]));
});

test('an activity of another app has no snapshot', async () => {
  const other = { name: 'run.fit', bytes: (await import('node:fs')).readFileSync(new URL('../../../viewer/tests/fixtures/other_app/run.fit', import.meta.url)) };
  await assert.rejects(readSnapshot([other]), withCode(ExportError, 'otherApp'));
});

test('the worker reply holds the snapshot, the code of a reading error, or unexpected', async () => {
  assert.equal((await replyFor([await fixture('practice.fit')])).snapshot.kind, 'practice');
  assert.equal((await replyFor([bogus('a.fit')])).error.code, 'unreadable');
  assert.deepEqual((await replyFor(null)).error, { code: 'unexpected', details: {} });
});

test('the worker reader gives the snapshot, or the error of the files', async () => {
  const reader = new WorkerSnapshotReader();
  assert.equal((await reader.read([await fixture('match_2.fit')])).kind, 'match');
  await assert.rejects(reader.read([bogus('a.fit')]), withCode(ExportError, 'unreadable'));
});

test('a worker past its deadline or out of memory is stopped and reads as unexpected', async () => {
  await assert.rejects(new WorkerSnapshotReader({ timeoutMs: 1, memoryMb: 256 }).read([await fixture('match_1.fit')]), withCode(ExportError, 'unexpected'));
  const failing = new WorkerSnapshotReader(undefined, new URL('../helpers/failing_worker.js', import.meta.url));
  await assert.rejects(failing.read([]), withCode(ExportError, 'unexpected'));
});
