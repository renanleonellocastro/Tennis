// The bootstrap starts the page with the globals of the browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FakeClipboard, FakeDocument, FakeStorage, FakeWindow } from './helpers/fake_dom.js';

function replaceGlobal(name, value) {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

test('loading main.js shows the landing', async () => {
  const document = new FakeDocument();
  const window = new FakeWindow();
  window.localStorage = new FakeStorage();
  replaceGlobal('document', document);
  replaceGlobal('window', window);
  replaceGlobal('navigator', { clipboard: new FakeClipboard() });
  await import('../js/main.js');
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(document.getElementById('landing').innerHTML, /Drop the .fit or .zip file here/);
});
