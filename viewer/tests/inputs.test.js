// What the person dropped (.fit files and the .zip of Garmin Connect) turned into the FIT files to read.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitInputs } from '../js/files/inputs.js';
import { exportErrorWithCode } from './helpers/export_errors.js';
import { storedEntry, zipArchive } from './helpers/zip_writer.js';

const CONTENT = new TextEncoder().encode('activity');

function names(files) {
  return files.map((file) => file.name);
}

test('a FIT file is taken with its bytes', async () => {
  const [file] = await fitInputs([new File([CONTENT], 'match.fit')]);
  assert.deepEqual([file.name, [...file.bytes]], ['match.fit', [...CONTENT]]);
});

test('the extension is read without regard to case', async () => {
  assert.deepEqual(names(await fitInputs([new File([CONTENT], 'MATCH.FIT')])), ['MATCH.FIT']);
});

test('a zip gives its FIT files and leaves out the others and the hidden ones', async () => {
  const entries = ['a.fit', 'notes.txt', '__MACOSX/._a.fit'].map((name) => storedEntry(name, CONTENT));
  assert.deepEqual(names(await fitInputs([new File([zipArchive(entries)], 'export.zip')])), ['a.fit']);
});

test('a zip without FIT files is refused', async () => {
  const archive = zipArchive([storedEntry('notes.txt', CONTENT)]);
  await assert.rejects(fitInputs([new File([archive], 'export.zip')]), exportErrorWithCode('emptyZip'));
});

test('a file that is neither FIT nor zip is refused', async () => {
  await assert.rejects(fitInputs([new File([CONTENT], 'notes.txt')]), exportErrorWithCode('notFitOrZip'));
});

test('the files of several choices come in the order they were chosen', async () => {
  const archive = zipArchive([storedEntry('b.fit', CONTENT), storedEntry('c.fit', CONTENT)]);
  const files = [new File([CONTENT], 'a.fit'), new File([archive], 'export.zip')];
  assert.deepEqual(names(await fitInputs(files)), ['a.fit', 'b.fit', 'c.fit']);
});
