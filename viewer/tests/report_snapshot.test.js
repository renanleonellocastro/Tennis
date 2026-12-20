// The snapshot keeps what the report needs, and the share link carries it whole.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportFiles } from '../js/export/exporter.js';
import { decodeShare, encodeShare, FRAGMENT_PREFIX } from '../js/report/share.js';
import { SNAPSHOT_VERSION, makeSnapshot } from '../js/report/snapshot.js';
import { fixtureFiles, fixtureSnapshot } from './helpers/reports.js';

const NAMES = ['Ana', 'Bia'];

test('an activity of another app has no snapshot', () => {
  assert.equal(makeSnapshot(exportFiles(fixtureFiles('other_app'))), null);
});

test('a match snapshot keeps the packed entries, their times and the court track in decimeters', () => {
  const snapshot = fixtureSnapshot('full_match');
  assert.equal(snapshot.kind, 'match');
  assert.equal(snapshot.v, SNAPSHOT_VERSION);
  assert.equal(snapshot.entries.length, snapshot.times.length);
  assert.equal(snapshot.track.length, snapshot.hr.length);
  assert.ok(snapshot.track.every((position) => position.every(Number.isInteger)));
});

test('a match without positions has no track', () => {
  assert.equal(fixtureSnapshot('detailed_match').track, null);
});

test('a practice snapshot keeps one row for each block', () => {
  const snapshot = fixtureSnapshot('practice');
  assert.equal(snapshot.kind, 'practice');
  assert.deepEqual(snapshot.blocks, [[8, 2, 60, 40, 30], [1, 2, 40, 10, 5]]);
});

for (const name of ['full_match', 'detailed_match', 'practice', 'empty_match']) {
  test(`the share link of ${name} gives back the same snapshot and names`, async () => {
    const snapshot = fixtureSnapshot(name);
    const fragment = await encodeShare(snapshot, NAMES, 'pt');
    assert.ok(fragment.startsWith(FRAGMENT_PREFIX));
    assert.match(fragment.slice(FRAGMENT_PREFIX.length), /^[\w-]+$/);
    assert.deepEqual(await decodeShare(fragment), { snapshot, names: NAMES, language: 'pt' });
  });
}

test('a link without a language, or with one this page lacks, has no language', async () => {
  const snapshot = fixtureSnapshot('practice');
  assert.equal((await decodeShare(await encodeShare(snapshot, NAMES))).language, null);
  assert.equal((await decodeShare(await encodeShare(snapshot, NAMES, 'xx'))).language, null);
});

test('an address without a report fragment holds no report', async () => {
  assert.equal(await decodeShare('#top'), null);
});

test('a link of another version is refused', async () => {
  const fragment = await encodeShare({ ...fixtureSnapshot('practice'), v: SNAPSHOT_VERSION + 1 }, NAMES);
  await assert.rejects(decodeShare(fragment), /version/);
});

test('a link without two names is refused', async () => {
  await assert.rejects(decodeShare(await encodeShare(fixtureSnapshot('practice'), ['Ana'])), /version/);
});

test('a damaged link is refused', async () => {
  await assert.rejects(decodeShare(`${FRAGMENT_PREFIX}AAAA`));
});
