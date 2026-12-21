// The texts of both languages, and the views on the inputs the pages rarely meet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpError } from '../../src/http/http_error.js';
import { messageOf } from '../../src/http/validation_reply.js';
import { ValidationError } from '../../src/domain/validation_error.js';
import { isLanguage, languageOf, languagePack, TEXTS } from '../../src/web/i18n/languages.js';
import { errorPage } from '../../src/web/views/error_view.js';

const SAMPLES = Object.freeze([1, 2, 'Ana', { name: '', email: '' }, { name: 'Op', email: 'op@example.com' }]);

function shapeOf(value) {
  if (typeof value === 'function') {
    return 'function';
  }
  if (Array.isArray(value) || typeof value !== 'object') {
    return typeof value;
  }
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shapeOf(inner)]));
}

function functionsOf(value, path = []) {
  if (typeof value === 'function') {
    return [{ path: path.join('.'), call: value }];
  }
  return typeof value === 'object' && !Array.isArray(value) ? Object.entries(value).flatMap(([key, inner]) => functionsOf(inner, [...path, key])) : [];
}

test('both languages have the same texts, in the same shape', () => {
  assert.deepEqual(shapeOf(TEXTS.pt), shapeOf(TEXTS.en));
});

test('every text that depends on a value gives words for one, many, a name and the operator', () => {
  for (const language of Object.keys(TEXTS)) {
    for (const { path, call } of functionsOf(TEXTS[language])) {
      for (const sample of SAMPLES) {
        assert.ok(JSON.stringify(call(sample, sample)).length > 2, `${language} ${path}`);
      }
    }
  }
});

test('every error the service raises has a title and words in both languages', () => {
  const raised = [[400, 'badRequest'], [403, 'forbidden'], [404, 'notFound'], [413, 'tooLarge'], [429, 'tooMany'], [500, 'unexpected']];
  for (const language of Object.keys(TEXTS)) {
    const view = { ...languagePack(language), user: null, isMember: false, csrfToken: 't', currentPath: '/', ads: null, adsChoice: null, operator: {} };
    for (const [status, code] of raised) {
      const page = errorPage(view, new HttpError(status, code));
      assert.equal(page.status, status);
      assert.match(page.body, new RegExp(TEXTS[language].errorPages.titles[status]));
    }
  }
});

test('the words of a validation error, with its details when it has them', () => {
  const view = languagePack('en');
  assert.match(messageOf(view, new ValidationError('badEmail')), /email/);
  assert.match(messageOf(view, new ValidationError('fileTooLarge', { file: 'big.fit' })), /big\.fit/);
});

test('the language comes from the saved choice, then the browser, then English', () => {
  assert.equal(languageOf('pt', 'en-US'), 'pt');
  assert.equal(languageOf(undefined, 'pt-BR,pt;q=0.9,en;q=0.8'), 'pt');
  assert.equal(languageOf(undefined, undefined), 'en');
  assert.equal(languageOf('xx', ' ; ,'), 'en');
  assert.deepEqual([isLanguage('pt'), isLanguage('xx'), isLanguage(undefined)], [true, false, false]);
});
