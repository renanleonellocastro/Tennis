// The small parts around the requests: settings, mailers, tokens, cookies, form tokens, limits and routing.
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { BrevoMailer } from '../../src/adapters/mail/brevo_mailer.js';
import { ConsoleMailer } from '../../src/adapters/mail/console_mailer.js';
import { FileMailer } from '../../src/adapters/mail/file_mailer.js';
import { MailError } from '../../src/adapters/mail/mail_error.js';
import { SmtpMailer } from '../../src/adapters/mail/smtp_mailer.js';
import { createMailer } from '../../src/adapters/mail/mailer_factory.js';
import { TokenFactory } from '../../src/adapters/security/token_factory.js';
import { SystemClock } from '../../src/adapters/system_clock.js';
import { ConfigError } from '../../src/config/config_error.js';
import { loadConfig } from '../../src/config/config.js';
import { readBody, readMultipart } from '../../src/http/body_reader.js';
import { clientAddressOf } from '../../src/http/client_address.js';
import { cookieOf, parseCookies } from '../../src/http/cookies.js';
import { CsrfGuard } from '../../src/http/csrf_guard.js';
import { RateLimiter } from '../../src/http/rate_limiter.js';
import { Router } from '../../src/http/router.js';
import { securityHeaders } from '../../src/http/security_headers.js';
import { StaticFiles } from '../../src/http/static_files.js';
import { ManualClock } from '../helpers/clock.js';
import { TEST_SECRET } from '../helpers/test_config.js';

const MESSAGE = Object.freeze({ to: 'ana@example.com', subject: 'Sign in', text: 'Open http://x/login' });

test('the settings have safe defaults and refuse a short secret', () => {
  const config = loadConfig({ TENNIS_STATS_SECRET: TEST_SECRET });
  assert.deepEqual([config.host, config.port, config.baseUrl, config.isSecure, config.trustsProxy, config.ads], ['127.0.0.1', 8080, 'http://localhost:8080', false, false, null]);
  assert.equal(config.mail.kind, 'console');
  assert.throws(() => loadConfig({ TENNIS_STATS_SECRET: 'short' }), ConfigError);
  assert.throws(() => loadConfig({}), ConfigError);
});

test('the settings read the address, proxy, ads and operator from the environment', () => {
  const env = { TENNIS_STATS_SECRET: TEST_SECRET, TENNIS_STATS_BASE_URL: 'https://stats.example/', TENNIS_STATS_TRUST_PROXY: 'true', TENNIS_STATS_PORT: '9000' };
  const config = loadConfig({ ...env, TENNIS_STATS_ADSENSE_CLIENT: 'ca-pub-1', TENNIS_STATS_ADSENSE_SLOT: '2', TENNIS_STATS_OPERATOR_NAME: 'Op', TENNIS_STATS_CONTACT_EMAIL: 'op@x.io' });
  assert.deepEqual([config.baseUrl, config.isSecure, config.trustsProxy, config.port], ['https://stats.example', true, true, 9000]);
  assert.deepEqual({ ...config.ads }, { client: 'ca-pub-1', slot: '2' });
  assert.deepEqual({ ...config.operator }, { name: 'Op', email: 'op@x.io' });
  assert.equal(loadConfig({ ...env, TENNIS_STATS_ADSENSE_CLIENT: 'ca-pub-1' }).ads, null);
});

test('the console mailer logs the message', async () => {
  const lines = [];
  await new ConsoleMailer((line) => lines.push(line)).send(MESSAGE);
  assert.match(lines[0], /ana@example\.com: Sign in\nOpen/);
});

test('the file mailer writes one private JSON file per message', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'tennis-mail-'));
  await new FileMailer(join(folder, 'mail'), new ManualClock()).send(MESSAGE);
  const [name] = await readdir(join(folder, 'mail'));
  assert.deepEqual(JSON.parse(await readFile(join(folder, 'mail', name), 'utf8')), MESSAGE);
  await rm(folder, { recursive: true });
});

test('the Brevo mailer posts the message with the key, and fails when Brevo refuses it', async () => {
  const calls = [];
  const fetchOf = (ok) => async (url, init) => calls.push({ url, init }) && { ok, status: ok ? 201 : 401 };
  await new BrevoMailer({ apiKey: 'key', from: 'no-reply@x.io', fetch: fetchOf(true) }).send(MESSAGE);
  const body = JSON.parse(calls[0].init.body);
  assert.equal(calls[0].init.headers['api-key'], 'key');
  assert.deepEqual([body.sender.email, body.to[0].email, body.subject, body.textContent], ['no-reply@x.io', MESSAGE.to, MESSAGE.subject, MESSAGE.text]);
  await assert.rejects(new BrevoMailer({ apiKey: 'key', from: 'a@x.io', fetch: fetchOf(false) }).send(MESSAGE), MailError);
  await new BrevoMailer({ apiKey: 'key', from: 'no-reply@x.io', fetch: fetchOf(true) }).send({ ...MESSAGE, html: '<p>Sign in</p>' });
  const both = JSON.parse(calls.at(-1).init.body);
  assert.deepEqual([body.htmlContent, both.textContent, both.htmlContent], [undefined, MESSAGE.text, '<p>Sign in</p>']);
});

test('the mailer factory builds the named sender and refuses an unknown or incomplete one', () => {
  const edges = { log: () => {}, clock: new ManualClock(), fetch: async () => ({ ok: true }) };
  const mail = { kind: 'console', directory: 'x', from: '', brevoApiKey: '' };
  assert.ok(createMailer(mail, edges) instanceof ConsoleMailer);
  assert.ok(createMailer({ ...mail, kind: 'file' }, edges) instanceof FileMailer);
  assert.ok(createMailer({ ...mail, kind: 'brevo', from: 'a@x.io', brevoApiKey: 'k' }, edges) instanceof BrevoMailer);
  assert.throws(() => createMailer({ ...mail, kind: 'brevo' }, edges), ConfigError);
  assert.throws(() => createMailer({ ...mail, kind: 'brevo', brevoApiKey: 'k' }, edges), ConfigError);
  assert.throws(() => createMailer({ ...mail, kind: 'pigeon' }, edges), ConfigError);
  const smtp = { host: 'smtp.gmail.com', port: 465, user: 'me@gmail.com', password: 'p' };
  assert.ok(createMailer({ ...mail, kind: 'gmail', from: 'me@gmail.com', smtp }, edges) instanceof SmtpMailer);
  assert.ok(createMailer({ ...mail, kind: 'smtp', from: 'me@gmail.com', smtp }, edges) instanceof SmtpMailer);
  assert.throws(() => createMailer({ ...mail, kind: 'gmail', smtp }, edges), ConfigError);
  assert.throws(() => createMailer({ ...mail, kind: 'gmail', from: 'me@gmail.com', smtp: { ...smtp, password: '' } }, edges), ConfigError);
  assert.throws(() => createMailer({ ...mail, kind: 'gmail', from: 'me@gmail.com', smtp: { ...smtp, user: '' } }, edges), ConfigError);
});

test('the SMTP settings default to Gmail over TLS and drop the spaces Google shows in an app password', () => {
  const defaults = loadConfig({ TENNIS_STATS_SECRET: TEST_SECRET }).mail.smtp;
  assert.deepEqual({ ...defaults }, { host: 'smtp.gmail.com', port: 465, user: '', password: '' });
  const env = { TENNIS_STATS_SECRET: TEST_SECRET, SMTP_HOST: 'smtp.x.io', SMTP_PORT: '2465', SMTP_USER: 'me@x.io', SMTP_PASSWORD: 'abcd efgh ijkl mnop' };
  assert.deepEqual({ ...loadConfig(env).mail.smtp }, { host: 'smtp.x.io', port: 2465, user: 'me@x.io', password: 'abcdefghijklmnop' });
});

test('tokens are random and kept as a stable hash', () => {
  const tokens = new TokenFactory();
  assert.notEqual(tokens.newToken(), tokens.newToken());
  assert.equal(tokens.newToken().length, 43);
  assert.equal(tokens.hashOf('a'), tokens.hashOf('a'));
  assert.equal(tokens.hashOf('a').length, 64);
});

test('cookies are read from the header and written HttpOnly, Lax, Secure on https', () => {
  assert.deepEqual([...parseCookies('a=1; b=x%20y; broken; =z')], [['a', '1'], ['b', 'x y']]);
  assert.deepEqual([...parseCookies(undefined)], []);
  assert.equal(cookieOf('a', 'x y', { maxAgeSeconds: 60, isSecure: false }), 'a=x%20y; Path=/; Max-Age=60; HttpOnly; SameSite=Lax');
  assert.match(cookieOf('a', '', { maxAgeSeconds: 0, isSecure: true }), /; Secure$/);
});

test('a form token is valid only for its own seed and secret', () => {
  const guard = new CsrfGuard(TEST_SECRET);
  const seed = guard.newSeed();
  const token = guard.tokenFor(seed);
  assert.equal(guard.isValid(seed, token), true);
  assert.equal(guard.isValid(guard.newSeed(), token), false);
  assert.equal(guard.isValid(seed, `${token}x`), false);
  assert.equal(guard.isValid(seed, undefined), false);
  assert.equal(guard.isValid(undefined, token), false);
  assert.equal(new CsrfGuard(`${TEST_SECRET}!`).isValid(seed, token), false);
});

test('the rate limiter counts per key and window, and forgets old windows when full', () => {
  const clock = new ManualClock();
  const limiter = new RateLimiter({ limit: 2, windowMs: 60000, clock });
  assert.deepEqual([limiter.tryTake('a'), limiter.tryTake('a'), limiter.tryTake('a'), limiter.tryTake('b')], [true, true, false, true]);
  clock.advanceMinutes(1);
  assert.equal(limiter.tryTake('a'), true);
  for (let index = 0; index < 10000; index += 1) {
    limiter.windows.set(`k${index}`, { start: 0, count: 1 });
  }
  limiter.tryTake('a');
  assert.deepEqual([...limiter.windows.keys()], ['a']);
});

test('the client address comes from the proxy only when it is trusted', () => {
  const request = (forwarded, remoteAddress) => ({ headers: forwarded ? { 'x-forwarded-for': forwarded } : {}, socket: { remoteAddress } });
  assert.equal(clientAddressOf(request('1.1.1.1, 2.2.2.2', '9.9.9.9'), true), '2.2.2.2');
  assert.equal(clientAddressOf(request('1.1.1.1', '9.9.9.9'), false), '9.9.9.9');
  assert.equal(clientAddressOf(request(null, '9.9.9.9'), true), '9.9.9.9');
  assert.equal(clientAddressOf(request(null, undefined), false), 'unknown');
});

test('the router matches method and path and gives the id as a number', () => {
  const router = new Router().add('GET', '/matches/:id', 'show').add('POST', '/matches/:id/delete', 'delete');
  assert.deepEqual(router.match('GET', '/matches/12'), { handler: 'show', params: { id: 12 } });
  assert.equal(router.match('GET', '/matches/0'), null);
  assert.equal(router.match('POST', '/matches/12'), null);
  assert.equal(router.match('POST', '/matches/3/delete').params.id, 3);
});

test('the security headers allow the ad network only on a page with ads', () => {
  const plain = securityHeaders({ isSecure: false, loadsAds: false });
  const ads = securityHeaders({ isSecure: true, loadsAds: true });
  assert.doesNotMatch(plain['content-security-policy'], /googlesyndication/);
  assert.match(ads['content-security-policy'], /frame-src https:\/\/googleads/);
  assert.equal(plain['strict-transport-security'], undefined);
  assert.equal(ads['strict-transport-security'], 'max-age=31536000');
});

test('the static files serve known types inside their folder only', async () => {
  const files = new StaticFiles([{ prefix: '/static/', root: new URL('../../public', import.meta.url).pathname }]);
  assert.equal((await files.serve('GET', '/static/css/service.css')).status, 200);
  assert.equal(await files.serve('GET', '/other/x.css'), null);
  assert.equal(await files.serve('POST', '/static/css/service.css'), null);
  for (const path of ['/static/../src/app.js', '/static/%2e%2e/src/x.js', '/static/%E0%A4%A.js', '/static/a%00.js', '/static/css/none.css', '/static/css/service.map']) {
    assert.equal((await files.serve('GET', path)).status, 404, path);
  }
});

const requestOf = (chunks, headers = {}) => Object.assign(Readable.from(chunks), { headers });

test('a body is read whole up to its limit and refused past it', async () => {
  assert.equal((await readBody(requestOf([Buffer.from('ab'), Buffer.from('cd')]), 4)).toString(), 'abcd');
  await assert.rejects(readBody(requestOf([Buffer.from('abcde')]), 4), { status: 413 });
  await assert.rejects(readBody(requestOf([], { 'content-length': '5' }), 4), { status: 413 });
});

test('a multipart body that does not parse is a bad request', async () => {
  await assert.rejects(readMultipart(requestOf([Buffer.from('nonsense')], { 'content-type': 'multipart/form-data; boundary=x' }), 100), { status: 400 });
});

test('the system clock tells the real time', () => {
  const before = Date.now();
  const now = new SystemClock().now().getTime();
  assert.ok(now >= before && now <= Date.now());
});
