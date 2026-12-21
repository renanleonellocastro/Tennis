// The sign in email: the HTML version in both languages, its escaping and links, and the plain text beside it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emailComposer } from '../../src/app.js';
import { signInEmail } from '../../src/web/email/sign_in_email.js';
import { TEXTS } from '../../src/web/i18n/languages.js';

const BASE_URL = 'https://stats.example';
const LINK = 'https://stats.example/login/verify?token=abc&next=1';

test('the sign in email has the subject, the text version and the HTML version in each language', () => {
  for (const [language, texts] of Object.entries(TEXTS)) {
    const email = signInEmail(texts.email, { link: LINK, baseUrl: BASE_URL, language });
    assert.equal(email.subject, texts.email.subject);
    assert.ok(email.text.includes(LINK), language);
    assert.ok(!email.text.includes('<'), language);
    assert.match(email.html, new RegExp(`^<!DOCTYPE html><html lang="${language}">`));
    for (const key of ['title', 'lead', 'button', 'validity', 'fallback', 'tagline', 'site', 'privacy', 'source']) {
      assert.ok(email.html.includes(texts.email[key]), `${language} ${key}`);
    }
  }
});

test('the button and the fallback both carry the link, escaped', () => {
  const { html } = signInEmail(TEXTS.en.email, { link: LINK, baseUrl: BASE_URL, language: 'en' });
  const escaped = 'https://stats.example/login/verify?token=abc&amp;next=1';
  assert.equal(html.split(`href="${escaped}"`).length - 1, 2);
  assert.ok(html.includes(`>${escaped}</a>`));
  assert.ok(!html.includes(LINK));
});

test('the banner, site, privacy and source links are absolute and in the language of the email', () => {
  const { html } = signInEmail(TEXTS.pt.email, { link: LINK, baseUrl: BASE_URL, language: 'pt' });
  assert.ok(html.includes(`src="${BASE_URL}/static/email/banner-pt.png"`));
  assert.ok(html.includes(`href="${BASE_URL}/privacy"`));
  assert.ok(html.includes(`href="${BASE_URL}/"`));
  assert.ok(html.includes('href="https://github.com/renanleonellocastro/Tennis"'));
  assert.deepEqual([...html.matchAll(/<img /g)].length, 1);
  assert.match(html, /prefers-color-scheme:dark/);
});

test('every value that comes from outside is escaped', () => {
  const texts = { ...TEXTS.en.email, title: '<script>alert(1)</script>' };
  const { html } = signInEmail(texts, { link: 'https://x/"><img src=y>', baseUrl: 'https://a"b', language: 'e"n' });
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('"><img src=y>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('https://a&quot;b/privacy'));
  assert.ok(html.includes('lang="e&quot;n"'));
});

test('the composer of the service builds the message for the address and language asked', () => {
  const message = emailComposer(BASE_URL)({ to: 'ana@example.com', language: 'pt', link: LINK });
  assert.equal(message.to, 'ana@example.com');
  assert.equal(message.subject, TEXTS.pt.email.subject);
  assert.ok(message.text.includes(LINK));
  assert.ok(message.html.includes('banner-pt.png'));
});
