// Reports built from the parity fixtures, the same way the page builds them from dropped files.
import { readFileSync } from 'node:fs';
import { exportFiles } from '../../js/export/exporter.js';
import { buildReport } from '../../js/report/model.js';
import { makeSnapshot } from '../../js/report/snapshot.js';

const FIXTURES = new URL('../fixtures/', import.meta.url);

export function fixtureFiles(name) {
  const expected = JSON.parse(readFileSync(new URL(`${name}/expected.json`, FIXTURES), 'utf8'));
  return expected.files.map((file) => ({ name: file, bytes: new Uint8Array(readFileSync(new URL(`${name}/${file}`, FIXTURES))) }));
}

/** A dropped file as the browser gives it: a name and the bytes behind arrayBuffer(). */
export function browserFile(name, bytes) {
  return { name, arrayBuffer: async () => bytes.slice().buffer };
}

export function fixtureSnapshot(name) {
  return makeSnapshot(exportFiles(fixtureFiles(name)));
}

export function fixtureReport(name) {
  return buildReport(fixtureSnapshot(name));
}
