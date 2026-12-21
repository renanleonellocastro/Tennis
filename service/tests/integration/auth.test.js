// Signing in with an emailed link, the first visit, and signing out, through the real HTTP server.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { signIn, signUp } from '../helpers/members.js';
import { rateLimits } from '../../src/app.js';
import { START, ManualClock } from '../helpers/clock.js';
import { startApp } from '../helpers/test_app.js';
import { WebClient } from '../helpers/web_client.js';

let app;
before(async () => {
  app = await startApp();
});
after(() => app.close());

/** A service of its own with the real limits, so its count starts at zero. */
async function withRealLimits(work) {
  const clock = new ManualClock(START);
  const limited = await startApp({ edges: { clock, limits: rateLimits(clock) } });
  try {
    await work(limited);
  } finally {
    await limited.close();
  }
}

test('the login page sends a link that signs a new person in and leads to the welcome page', async () => {
  const client = new WebClient(app.baseUrl);
  await client.get('/login');
  const sent = await client.post('/login', { email: ' Ana@Example.com ' });
  assert.equal(sent.status, 200);
  assert.match(sent.body, /ana@example\.com/);
  assert.equal(app.mailer.messages.at(-1).to, 'ana@example.com');
  const confirm = await client.get(app.mailer.lastLinkPath());
  assert.match(confirm.body, /name="token"/);
  const verified = await client.post('/login/verify', { token: app.mailer.lastToken() });
  assert.deepEqual([verified.status, verified.location], [303, '/welcome']);
  assert.match(verified.headers.get('set-cookie'), /tennis_session=.+HttpOnly; SameSite=Lax/);
});

test('a link works once, and an old one not at all', async () => {
  const client = new WebClient(app.baseUrl);
  await client.get('/login');
  await client.post('/login', { email: 'once@example.com' });
  const token = app.mailer.lastToken();
  await client.get(app.mailer.lastLinkPath());
  await client.post('/login/verify', { token });
  const again = await client.post('/login/verify', { token });
  assert.equal(again.status, 400);
  await client.get('/login');
  await client.post('/login', { email: 'late@example.com' });
  app.clock.advanceMinutes(16);
  await client.get(app.mailer.lastLinkPath());
  assert.equal((await client.post('/login/verify', { token: app.mailer.lastToken() })).status, 400);
});

test('a malformed address shows the form again with the reason', async () => {
  const client = new WebClient(app.baseUrl);
  await client.get('/login?');
  const reply = await client.post('/login', { email: 'nope' });
  assert.equal(reply.status, 422);
  assert.match(reply.body, /value="nope"/);
  await client.get('/login');
  assert.equal((await client.post('/login')).status, 422);
});

test('the welcome page requires a name and the terms, and the health consent is optional', async () => {
  const client = await signIn(app, 'new@example.com');
  assert.equal((await client.get('/history')).location, '/welcome');
  assert.equal((await client.get('/')).location, '/welcome');
  await client.get('/welcome');
  assert.equal((await client.post('/welcome', { name: 'Bea' })).status, 422);
  assert.equal((await client.post('/welcome', { name: ' ', terms: 'yes' })).status, 422);
  const done = await client.post('/welcome', { name: 'Bea', terms: 'yes' });
  assert.equal(done.location, '/upload');
  assert.equal((await client.get('/welcome')).location, '/history');
  assert.equal((await client.get('/login')).location, '/history');
  assert.equal((await client.get('/')).location, '/history');
  assert.match((await client.get('/account')).body, /Bea/);
});

test('a returning member goes straight to the history', async () => {
  await signUp(app, 'back@example.com');
  const client = await signIn(app, 'back@example.com');
  assert.equal(client.lastPage.includes('csrf'), true);
  const again = await new WebClient(app.baseUrl);
  await again.get('/login');
  await again.post('/login', { email: 'back@example.com' });
  await again.get(app.mailer.lastLinkPath());
  assert.equal((await again.post('/login/verify', { token: app.mailer.lastToken() })).location, '/history');
});

test('signing out ends the session, even when asked twice', async () => {
  const client = await signUp(app, 'out@example.com');
  await client.get('/account');
  const out = await client.post('/logout');
  assert.equal(out.location, '/');
  assert.equal((await client.get('/history')).location, '/login');
  await client.get('/login');
  assert.equal((await client.post('/logout')).location, '/');
});

test('pages for members send others to the login page', async () => {
  const client = new WebClient(app.baseUrl);
  for (const path of ['/history', '/upload', '/account', '/matches/1', '/compare?id=1&id=2', '/welcome']) {
    assert.equal((await client.get(path)).location, '/login', path);
  }
});

test('too many links for one address or from one place are refused for a while', () => withRealLimits(async (app) => {
  const client = new WebClient(app.baseUrl);
  const ask = async (email) => {
    await client.get('/login');
    return (await client.post('/login', { email })).status;
  };
  const replies = [];
  for (let index = 0; index < 4; index += 1) {
    replies.push(await ask('many@example.com'));
  }
  assert.deepEqual(replies, [200, 200, 200, 429]);
  for (let index = 0; index < 6; index += 1) {
    await ask(`other${index}@example.com`);
  }
  assert.equal(await ask('last@example.com'), 429);
}));

test('too many tries of links from one place are refused for a while', () => withRealLimits(async (app) => {
  const client = new WebClient(app.baseUrl);
  await client.get('/login/verify?token=x');
  const csrf = client.token();
  const replies = [];
  for (let index = 0; index < 31; index += 1) {
    replies.push((await client.post('/login/verify', { token: 'wrong', csrf })).status);
  }
  assert.equal(replies[0], 400);
  assert.equal(replies.at(-1), 429);
}));

test('a link page without a token and a stale session cookie are harmless', async () => {
  const client = new WebClient(app.baseUrl);
  assert.equal((await client.get('/login/verify')).status, 200);
  client.cookies.set('tennis_session', 'forged');
  assert.equal((await client.get('/history')).location, '/login');
});

test('a welcome form without fields is shown again', async () => {
  const client = await signIn(app, 'blank@example.com');
  await client.get('/welcome');
  assert.equal((await client.post('/welcome')).status, 422);
});

test('a post without a content type is read as a plain form', async () => {
  const client = new WebClient(app.baseUrl);
  await client.get('/login');
  const reply = await client.request('/logout', { method: 'POST', body: new TextEncoder().encode(`csrf=${client.token()}`) });
  assert.equal(reply.location, '/');
});

test('too many uploads by one person in an hour are refused', () => withRealLimits(async (app) => {
  const client = await signUp(app, 'uploads@example.com');
  const statuses = [];
  for (let index = 0; index < 31; index += 1) {
    await client.get('/upload');
    statuses.push((await client.upload([])).status);
  }
  assert.deepEqual([statuses[0], statuses.at(-1)], [422, 429]);
}));
