// The public pages, the language, the ad choice and the protections every request goes through.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { signUp } from '../helpers/members.js';
import { startApp } from '../helpers/test_app.js';
import { WebClient } from '../helpers/web_client.js';

let app;
let adsApp;
before(async () => {
  app = await startApp({ env: { TENNIS_STATS_OPERATOR_NAME: 'Op <b>', TENNIS_STATS_CONTACT_EMAIL: 'op@example.com' } });
  adsApp = await startApp({ env: { TENNIS_STATS_ADSENSE_CLIENT: 'ca-pub-123', TENNIS_STATS_ADSENSE_SLOT: '456' } });
});
after(async () => {
  await app.close();
  await adsApp.close();
});

test('the public pages answer in English and Portuguese', async () => {
  const client = new WebClient(app.baseUrl);
  for (const path of ['/', '/privacy', '/terms', '/login']) {
    assert.equal((await client.get(path)).status, 200, path);
  }
  assert.match((await client.get('/privacy')).body, /Op &lt;b&gt;/);
  assert.match((await client.get('/privacy')).body, /op@example\.com/);
  const switched = await client.get('/language?to=pt&back=/privacy');
  assert.deepEqual([switched.location, /tennis_language=pt/.test(switched.headers.get('set-cookie'))], ['/privacy', true]);
  assert.match((await client.get('/privacy')).body, /<html lang="pt-BR"/);
  assert.match((await client.get('/terms')).body, /Termos/);
});

test('the browser language picks the first language, and a wrong choice changes nothing', async () => {
  const page = await fetch(`${app.baseUrl}/`, { headers: { 'accept-language': 'pt-BR,pt;q=0.9' } });
  assert.match(await page.text(), /lang="pt-BR"/);
  const client = new WebClient(app.baseUrl);
  const wrong = await client.get('/language?to=xx&back=https://evil.example');
  assert.equal(wrong.location, '/');
  assert.equal(wrong.headers.get('set-cookie')?.includes('tennis_language') ?? false, false);
});

test('without an AdSense id there is no ad, no banner and no ad page', async () => {
  const client = new WebClient(app.baseUrl);
  const home = await client.get('/');
  assert.doesNotMatch(home.body, /adsbygoogle|class="consent"|href="\/consent"/);
  assert.equal((await client.get('/consent')).status, 404);
});

test('with an AdSense id ads wait for consent, and loading them opens the policy to the ad network', async () => {
  const client = await signUp(adsApp, 'ads@example.com');
  const before = await client.get('/history');
  assert.match(before.body, /href="\/consent"/);
  assert.match(before.body, /<aside class="consent"/);
  assert.doesNotMatch(before.body, /pagead2/);
  assert.doesNotMatch(before.headers.get('content-security-policy'), /googlesyndication/);
  assert.match((await client.get('/consent')).body, /name="choice" value="granted"/);
  const accepted = await client.post('/consent', { choice: 'granted', back: '/history' });
  assert.equal(accepted.location, '/history');
  const after = await client.get('/history');
  assert.match(after.body, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-123/);
  assert.match(after.body, /data-ad-slot="456"/);
  assert.match(after.headers.get('content-security-policy'), /googlesyndication/);
  await client.get('/consent');
  assert.equal((await client.post('/consent', { choice: 'denied', back: '//evil.example' })).location, '/');
  assert.doesNotMatch((await client.get('/history')).body, /pagead2|class="consent"/);
  await client.get('/consent');
  assert.equal((await client.post('/consent', { choice: 'maybe' })).status, 400);
});

test('a post without the form token, or from another site, is refused', async () => {
  const client = await signUp(app, 'csrf@example.com');
  await client.get('/account');
  assert.equal((await client.post('/account/name', { name: 'X' }, { withToken: false })).status, 403);
  assert.equal((await client.post('/account/name', { name: 'X' }, { headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await client.post('/account/name', { name: 'X' }, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  await client.get('/account');
  assert.equal((await client.post('/account/name', { name: 'X' }, { headers: { 'sec-fetch-site': 'same-origin', origin: app.baseUrl } })).location, '/account?saved');
});

test('every answer carries the security headers, unknown pages are 404 and a failure shows no detail', async () => {
  const client = new WebClient(app.baseUrl);
  const home = await client.get('/');
  assert.match(home.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await client.get('/nowhere')).status, 404);
  assert.equal((await client.get('/static/../src/app.js')).status, 404);
  assert.equal((await client.get('/viewer/js/ui/page.js')).status, 200);
  assert.equal((await client.get('/healthz')).body, 'ok');
  const big = await client.request('/login', { method: 'POST', body: 'x'.repeat(70 * 1024), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  assert.equal(big.status, 413);
});

test('an unexpected failure is logged and shown as a plain error page', async () => {
  const broken = await startApp({ edges: { reader: { read: () => Promise.reject(new TypeError('boom')) } } });
  const client = await signUp(broken, 'boom@example.com');
  const { fixture } = await import('../helpers/web_client.js');
  await client.get('/upload');
  const reply = await client.upload([await fixture('practice.fit')]);
  assert.equal(reply.status, 422);
  broken.database.exec('DROP TABLE matches');
  const failed = await client.get('/history');
  assert.equal(failed.status, 500);
  assert.doesNotMatch(failed.body, /no such table/);
  assert.match(broken.logs.at(-1), /Unexpected error on GET \/history/);
  await broken.close();
});
