// Reports built from the parity fixtures, the same way the page builds them from dropped files.
import { readFileSync } from 'node:fs';
import { exportFiles } from '../../js/export/exporter.js';
import { buildReport } from '../../js/report/model.js';
import { makeSnapshot, SNAPSHOT_VERSION } from '../../js/report/snapshot.js';
import { packEntry, packSetup, RESULTS } from './match_script.js';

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

// A long match of one set after another of short serve stories: points on the first serve, points after a first
// fault and double faults, for both servers, so the second serve cards have plenty to count.
const SERVE_STORIES = Object.freeze(['fm', 'o', 'fo', 'm', 'ff', 'm', 'o', 'fm', 'fo', 'o', 'ff', 'm', 'fo']);
const STORY_ROUNDS = 30;
export const SECOND_SERVE_SCRIPT = SERVE_STORIES.join('').repeat(STORY_ROUNDS);
const SECONDS_BETWEEN = 20;
const MATCH_SECONDS = 3600;

/** The snapshot a file would give for a script of m, o and f entries, without heart rate, GPS or laps. */
export function scriptSnapshot(script) {
  const times = [...script].map((_, index) => SECONDS_BETWEEN * (index + 1));
  const entries = [...script].map((letter, index) => packEntry(RESULTS[letter], times[index]));
  const log = [entries.length, entries.length, 0];
  return { v: SNAPSHOT_VERSION, kind: 'match', start: null, totals: [MATCH_SECONDS, MATCH_SECONDS, 0, 0, 0], heart: null, setup: packSetup(), entries, times, sets: [], log, hr: [], track: null };
}

export function scriptReport(script) {
  return buildReport(scriptSnapshot(script));
}
