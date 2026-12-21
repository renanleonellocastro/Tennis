// Saving matches from files, the history with filters and trends, one match, comparing, renaming and deleting.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { WorkerSnapshotReader } from '../../src/adapters/fit/worker_snapshot_reader.js';
import { signUp, uploadFiles } from '../helpers/members.js';
import { startApp } from '../helpers/test_app.js';
import { fixture } from '../helpers/web_client.js';

let app;
before(async () => {
  app = await startApp({ edges: { reader: new WorkerSnapshotReader() } });
});
after(() => app.close());

const idOf = (location) => Number(/\/matches\/(\d+)/.exec(location)[1]);
const bogus = (name) => ({ name, bytes: new TextEncoder().encode(`${'x'.repeat(8)}.FIT and nothing more`) });

test('one match file is saved and opens its report, and the same file again finds it', async () => {
  const client = await signUp(app, 'one@example.com');
  const saved = await uploadFiles(client, [await fixture('match_1.fit')], { opponent: 'Bia' });
  assert.match(saved.location, /^\/matches\/\d+\?saved$/);
  const page = await client.get(saved.location);
  assert.equal(page.status, 200);
  assert.match(page.body, /id="report-data"/);
  assert.match(page.body, /Bia/);
  const again = await uploadFiles(client, [await fixture('match_1.fit')]);
  assert.equal(again.location, `/matches/${idOf(saved.location)}?duplicate`);
  assert.equal((await client.get(again.location)).status, 200);
});

test('many files are saved at once and listed newest first with their trends', async () => {
  const client = await signUp(app, 'many@example.com');
  const files = await Promise.all(['match_1.fit', 'match_2.fit', 'match_3.fit', 'practice.fit', 'match_4.zip'].map(fixture));
  const saved = await uploadFiles(client, files);
  assert.equal(saved.location, '/history?saved=5');
  const history = await client.get(saved.location);
  assert.match(history.body, /class="trend-grid"/);
  assert.ok(history.body.indexOf('6-1 6-1') < history.body.indexOf('2-6 3-6'));
});

test('a mix of new, known and unreadable files shows what happened to each', async () => {
  const client = await signUp(app, 'mix@example.com');
  await uploadFiles(client, [await fixture('match_2.fit')]);
  const reply = await uploadFiles(client, [await fixture('match_2.fit'), await fixture('practice.fit'), bogus('broken.fit')]);
  assert.equal(reply.status, 200);
  assert.match(reply.body, /broken\.fit/);
  assert.match(reply.body, /href="\/matches\/\d+"/);
  const known = await uploadFiles(client, [await fixture('match_2.fit'), await fixture('match_1.fit')]);
  assert.equal(known.status, 200);
  assert.doesNotMatch(known.body, /could not be saved/);
});

test('a practice has its report and no opponent field', async () => {
  const client = await signUp(app, 'practice@example.com');
  const saved = await uploadFiles(client, [await fixture('practice.fit')], { opponent: 'Nobody' });
  const page = await client.get(saved.location);
  assert.equal(page.status, 200);
  assert.doesNotMatch(page.body, /name="opponent"/);
});

test('a single unreadable file is reported with the viewer words', async () => {
  const client = await signUp(app, 'bad@example.com');
  const reply = await uploadFiles(client, [bogus('broken.fit')]);
  assert.equal(reply.status, 422);
  assert.match(reply.body, /not a FIT activity file/);
  assert.match(reply.body, /broken\.fit/);
});

test('files that are not activities or too many files are refused before reading', async () => {
  const client = await signUp(app, 'refused@example.com');
  const text = { name: 'notes.txt', bytes: new TextEncoder().encode('hello') };
  assert.equal((await uploadFiles(client, [text])).status, 422);
  assert.equal((await uploadFiles(client, [])).status, 422);
  const many = new Array(11).fill(await fixture('practice.fit'));
  assert.equal((await uploadFiles(client, many)).status, 422);
});

test('without the health consent a match is kept without heart rate and GPS', async () => {
  const client = await signUp(app, 'nohealth@example.com', { health: false });
  assert.match((await client.get('/upload')).body, /heart rate/i);
  const saved = await uploadFiles(client, [await fixture('match_3.fit')]);
  const exported = JSON.parse((await client.get('/account/export')).body);
  const { snapshot } = exported.matches[0];
  assert.deepEqual([snapshot.hr, snapshot.heart, snapshot.track], [[], null, null]);
  assert.equal(exported.consents.healthDataConsentAt, null);
  assert.equal((await client.get(saved.location)).status, 200);
});

test('the history filters by date, kind, result and opponent', async () => {
  const client = await signUp(app, 'filter@example.com');
  await uploadFiles(client, [await fixture('match_1.fit')], { opponent: 'Bia' });
  await uploadFiles(client, await Promise.all(['match_2.fit', 'practice.fit'].map(fixture)), { opponent: 'Carla' });
  const count = async (query) => ((await client.get(`/history?${query}`)).body.match(/name="id"/g) ?? []).length;
  assert.equal(await count(''), 3);
  assert.equal(await count('kind=practice'), 1);
  assert.equal(await count('result=won'), 1);
  assert.equal(await count('opponent=bia'), 1);
  assert.equal(await count('from=2026-11-20&to=2026-11-20'), 1);
  assert.match((await client.get('/history?opponent=nobody')).body, /href="\/history"/);
});

test('an empty history invites the first upload', async () => {
  const client = await signUp(app, 'empty@example.com');
  const page = await client.get('/history');
  assert.match(page.body, /href="\/upload"/);
  assert.doesNotMatch(page.body, /class="trend-grid"/);
});

test('matches are compared side by side, and a wrong pick is explained or not found', async () => {
  const client = await signUp(app, 'compare@example.com');
  await uploadFiles(client, await Promise.all(['match_1.fit', 'match_2.fit', 'practice.fit'].map(fixture)));
  const ids = [...(await client.get('/history')).body.matchAll(/name="id" value="(\d+)"/g)].map((found) => found[1]);
  const page = await client.get(`/compare?id=${ids[0]}&id=${ids[1]}&id=${ids[2]}`);
  assert.equal(page.status, 200);
  assert.match(page.body, /<table/);
  assert.equal((await client.get(`/compare?id=${ids[0]}`)).status, 400);
  assert.doesNotMatch((await client.get(`/compare?id=${ids[0]}`)).body, /<table/);
  assert.doesNotMatch((await client.get('/compare?id=abc&id=2')).body, /<table/);
  assert.equal((await client.get(`/compare?id=${ids[0]}&id=999999`)).status, 404);
});

test('the opponent of a match is renamed and the match is deleted', async () => {
  const client = await signUp(app, 'rename@example.com');
  const saved = await uploadFiles(client, [await fixture('match_4.fit')]);
  const id = idOf(saved.location);
  await client.get(saved.location);
  const renamed = await client.post(`/matches/${id}/opponent`, { opponent: 'Dora' });
  assert.equal(renamed.location, `/matches/${id}?renamed`);
  assert.match((await client.get(renamed.location)).body, /Dora/);
  const deleted = await client.post(`/matches/${id}/delete`);
  assert.equal(deleted.location, '/history?deleted');
  assert.equal((await client.get(deleted.location)).status, 200);
  assert.equal((await client.get(`/matches/${id}`)).status, 404);
  await client.get('/account');
  assert.equal((await client.post(`/matches/${id}/delete`)).status, 404);
});

test('a match of someone else can be neither seen, renamed, compared nor deleted', async () => {
  const owner = await signUp(app, 'owner@example.com');
  const id = idOf((await uploadFiles(owner, [await fixture('match_2.fit')])).location);
  const stranger = await signUp(app, 'stranger@example.com');
  const own = idOf((await uploadFiles(stranger, [await fixture('match_2.fit')])).location);
  assert.equal((await stranger.get(`/matches/${id}`)).status, 404);
  await stranger.get('/account');
  assert.equal((await stranger.post(`/matches/${id}/opponent`, { opponent: 'x' })).status, 404);
  await stranger.get('/account');
  assert.equal((await stranger.post(`/matches/${id}/delete`)).status, 404);
  assert.equal((await stranger.get(`/compare?id=${id}&id=${own}`)).status, 404);
  assert.equal((await owner.get(`/matches/${id}`)).status, 200);
});
