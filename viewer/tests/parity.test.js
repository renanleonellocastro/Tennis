// The JavaScript port of the converter against the output of the Python converter, case by case
// (tools/tests/viewer_fixtures.py writes the cases).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ExportError } from '../js/export/export_error.js';
import { exportFiles } from '../js/export/exporter.js';
import { pointRows } from '../js/export/points_rows.js';
import { blockRows } from '../js/export/practice_document.js';

const FIXTURES = new URL('./fixtures/', import.meta.url);

function caseFiles(name, files) {
  return files.map((file) => ({ name: file, bytes: new Uint8Array(readFileSync(new URL(`${name}/${file}`, FIXTURES))) }));
}

function rowsOf(result) {
  if (result.kind === 'practice') {
    return blockRows(result.document.practice);
  }
  return pointRows(result.match ? result.match.replay.rows : []);
}

for (const name of readdirSync(FIXTURES)) {
  const expected = JSON.parse(readFileSync(new URL(`${name}/expected.json`, FIXTURES), 'utf8'));
  test(`the viewer reads ${name} as the converter does`, () => {
    const files = caseFiles(name, expected.files);
    if (expected.refused) {
      assert.throws(() => exportFiles(files), ExportError);
      return;
    }
    const result = exportFiles(files);
    assert.deepEqual(JSON.parse(JSON.stringify(result.document)), expected.document);
    assert.deepEqual(rowsOf(result), expected.rows);
  });
}
