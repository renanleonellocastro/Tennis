// The account page: the name, the health data consent, the export of everything and the deletion of the account.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { signUp, uploadFiles } from '../helpers/members.js';
import { startApp } from '../helpers/test_app.js';
import { fixture } from '../helpers/web_client.js';

let app;
before(async () => {
  app = await startApp();
});
after(() => app.close());

test('the name is changed, and an empty one refused', async () => {
  const client = await signUp(app, 'name@example.com');
  await client.get('/account');
  assert.equal((await client.post('/account/name', { name: 'Ana Paula' })).location, '/account?saved');
  assert.match((await client.get('/account?saved')).body, /Ana Paula/);
  assert.equal((await client.post('/account/name', { name: '' })).status, 422);
});

test('withdrawing the health consent strips every saved match, and granting it again keeps new ones whole', async () => {
  const client = await signUp(app, 'health@example.com');
  await uploadFiles(client, [await fixture('match_1.fit')]);
  await client.get('/account');
  assert.equal((await client.post('/account/health/withdraw')).location, '/account?withdrawn');
  let exported = JSON.parse((await client.get('/account/export')).body);
  assert.deepEqual(exported.matches[0].snapshot.hr, []);
  assert.equal(exported.matches[0].hasHealthData, false);
  assert.match((await client.get('/account?withdrawn')).body, /Allow|Permitir/);
  assert.equal((await client.post('/account/health/grant')).location, '/account?granted');
  await uploadFiles(client, [await fixture('match_2.fit')]);
  exported = JSON.parse((await client.get('/account/export')).body);
  assert.equal(exported.matches.filter((match) => match.hasHealthData).length, 1);
  assert.notEqual(exported.consents.healthDataConsentAt, null);
});

test('the export is a JSON download of the account, consents and matches', async () => {
  const client = await signUp(app, 'export@example.com');
  await uploadFiles(client, [await fixture('practice.fit')]);
  const download = await client.get('/account/export');
  assert.match(download.headers.get('content-disposition'), /attachment; filename="tennis-stats-data\.json"/);
  const data = JSON.parse(download.body);
  assert.deepEqual(Object.keys(data), ['exportedAt', 'account', 'consents', 'matches']);
  assert.equal(data.account.email, 'export@example.com');
  assert.equal(data.matches.length, 1);
});

test('deleting the account needs the confirmation, then removes everything and signs out', async () => {
  const client = await signUp(app, 'gone@example.com');
  await uploadFiles(client, [await fixture('match_2.fit')]);
  await client.get('/account');
  assert.equal((await client.post('/account/delete')).status, 400);
  await client.get('/account');
  const gone = await client.post('/account/delete', { confirm: 'yes' });
  assert.equal(gone.status, 200);
  assert.match(gone.headers.get('set-cookie'), /tennis_session=; Path=\/; Max-Age=0/);
  assert.equal(app.database.prepare("SELECT count(*) AS n FROM users WHERE email = 'gone@example.com'").get().n, 0);
  assert.equal(app.database.prepare('SELECT count(*) AS n FROM matches m LEFT JOIN users u ON u.id = m.user_id WHERE u.id IS NULL').get().n, 0);
  assert.equal((await client.get('/history')).location, '/login');
});
