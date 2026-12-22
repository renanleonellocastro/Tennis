// The SMTP mailer (Gmail with an app password) against a local fake server, and the message it builds.
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { test } from 'node:test';
import { MailError } from '../../src/adapters/mail/mail_error.js';
import { headerText, mimeMessage } from '../../src/adapters/mail/mime_message.js';
import { SmtpMailer, splitReplies } from '../../src/adapters/mail/smtp_mailer.js';
import { ManualClock } from '../helpers/clock.js';
import { startFakeSmtp } from '../helpers/fake_smtp_server.js';

const SETTINGS = Object.freeze({ host: 'smtp.example.com', port: 465, user: 'me@example.com', password: 'app-password', from: 'me@example.com' });
const MESSAGE = Object.freeze({ to: 'ana@example.com', subject: 'Seu link de entrada é este', text: 'Open http://x/login\n.hidden', html: '<p>Sign in</p>' });

function decodedParts(data) {
  return [...data.matchAll(/base64\r\n\r\n([A-Za-z0-9+/=\r\n]+?)(?:\r\n--|$)/g)].map((match) => Buffer.from(match[1].replace(/\r\n/g, ''), 'base64').toString('utf8'));
}

async function sendThrough(answers, message = MESSAGE, timeoutMs = 2000) {
  const server = await startFakeSmtp(answers);
  const lines = [];
  const mailer = new SmtpMailer(SETTINGS, { clock: new ManualClock(), log: (line) => lines.push(line), connect: server.connect, timeoutMs });
  try {
    return { result: await mailer.send(message).then(() => 'sent', (error) => error), heard: server.heard, lines };
  } finally {
    await server.close();
  }
}

test('the SMTP mailer signs in, sends both parts from the sender and logs the reply that took the message', async () => {
  const { result, heard, lines } = await sendThrough({});
  assert.equal(result, 'sent');
  assert.deepEqual(heard[0], { host: 'smtp.example.com', port: 465, servername: 'smtp.example.com' });
  assert.equal(heard[2], `AUTH PLAIN ${Buffer.from('\0me@example.com\0app-password').toString('base64')}`);
  assert.deepEqual(heard.slice(3, 6), ['MAIL FROM:<me@example.com>', 'RCPT TO:<ana@example.com>', 'DATA']);
  const data = heard[6];
  assert.match(data, /^From: Tennis Stats <me@example.com>\r\nTo: <ana@example.com>\r\nSubject: =\?UTF-8\?B\?/);
  assert.match(data, /Content-Type: multipart\/alternative; boundary="tennis-stats-/);
  assert.deepEqual(decodedParts(data), [MESSAGE.text, MESSAGE.html]);
  assert.deepEqual(lines, ['Email accepted by smtp.example.com: 250 2.0.0 OK queued as 42']);
});

test('a message with no HTML goes as plain text alone', async () => {
  const { result, heard } = await sendThrough({}, { to: 'ana@example.com', subject: 'Sign in', text: 'Open it' });
  assert.equal(result, 'sent');
  assert.match(heard[6], /Subject: Sign in\r\n/);
  assert.match(heard[6], /MIME-Version: 1.0\r\nContent-Type: text\/plain; charset=UTF-8/);
  assert.deepEqual(decodedParts(heard[6]), ['Open it']);
});

test('the SMTP mailer fails with a MailError when the server refuses, hangs up, stays silent or is not there', async () => {
  const refused = await sendThrough({ AUTH: '535-5.7.8 Username and Password not accepted\r\n535 5.7.8 Learn more' });
  assert.ok(refused.result instanceof MailError);
  assert.match(refused.result.message, /535-5.7.8 Username/);
  assert.match((await sendThrough({ RCPT: '550 no such user' })).result.message, /550 no such user/);
  assert.match((await sendThrough({ EHLO: null })).result.message, /closed the connection/);
  assert.match((await sendThrough({ EHLO: '' }, MESSAGE, 50)).result.message, /did not answer in time/);
  const closed = createServer();
  await new Promise((resolve) => closed.listen(0, '127.0.0.1', resolve));
  const { port } = closed.address();
  await new Promise((resolve) => closed.close(resolve));
  const { connect } = await import('node:net');
  const mailer = new SmtpMailer(SETTINGS, { clock: new ManualClock(), log: () => {}, connect: () => connect(port, '127.0.0.1') });
  await assert.rejects(mailer.send(MESSAGE), (error) => error instanceof MailError && /^SMTP failed: /.test(error.message));
});

test('replies are cut where a final line ends, even when they arrive in pieces', () => {
  assert.deepEqual(splitReplies('250-a\r\n250 b\r\n220'), { replies: ['250-a\n250 b'], rest: '220' });
  assert.deepEqual(splitReplies('250-a\r\n250'), { replies: [], rest: '250-a\r\n250' });
  assert.deepEqual(splitReplies('250\r\n354 go\r\n'), { replies: ['250', '354 go'], rest: '' });
});

test('the message names its sender, encodes non ASCII headers and keeps base64 lines short', () => {
  assert.equal(headerText('Sign in'), 'Sign in');
  assert.equal(headerText('Olá'), `=?UTF-8?B?${Buffer.from('Olá').toString('base64')}?=`);
  const text = mimeMessage({ sender: { name: 'Tennis Stats', address: 'me@example.com' }, message: { ...MESSAGE, text: 'x'.repeat(300) }, date: new Date(0) });
  assert.match(text, /Date: Thu, 01 Jan 1970 00:00:00 GMT\r\nMessage-ID: <[0-9a-f-]+@example.com>/);
  assert.ok(text.split('\r\n').every((line) => line.length <= 998));
  assert.ok(text.split('\r\n').filter((line) => /^[A-Za-z0-9+/=]+$/.test(line)).every((line) => line.length <= 76));
});
