// Both languages have every text, and the first language follows the person and then the browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_LANGUAGE, LANGUAGES, otherLanguage, pickLanguage } from '../js/i18n/languages.js';

// Any parameter a text asks for gets a readable stand in, and the parameter object itself reads as text too.
const SAMPLE = new Proxy({}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 'sample' : `<${String(key)}>`) });

function shapeOf(value) {
  if (typeof value === 'function' || typeof value === 'string') {
    return typeof value;
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shapeOf(item)]));
}

function textsOf(value) {
  if (typeof value === 'function') {
    return [value(SAMPLE), value(0), value(1)];
  }
  return typeof value === 'string' ? [value] : Object.values(value).flatMap(textsOf);
}

test('English and Portuguese have the same texts, of the same kinds', () => {
  assert.deepEqual(shapeOf(LANGUAGES.pt), shapeOf(LANGUAGES.en));
});

test('every text of every language can be written', () => {
  for (const language of Object.values(LANGUAGES)) {
    assert.ok(textsOf(language).every((text) => typeof text === 'string' && text.length > 0));
  }
});

test('the stored choice wins, then the first known browser language, then English', () => {
  assert.equal(pickLanguage('pt', ['en-US']), 'pt');
  assert.equal(pickLanguage(null, ['de-DE', 'pt-BR', 'en']), 'pt');
  assert.equal(pickLanguage('xx', ['EN-gb']), 'en');
  assert.equal(pickLanguage(undefined, ['fr']), DEFAULT_LANGUAGE);
});

test('the language switch goes back and forth', () => {
  assert.equal(otherLanguage('en'), 'pt');
  assert.equal(otherLanguage('pt'), 'en');
});
