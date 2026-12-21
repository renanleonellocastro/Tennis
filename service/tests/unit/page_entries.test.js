// The entry scripts of the pages start their parts with the real browser objects, here stand ins.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSnapshot } from '../../src/adapters/fit/snapshot_reader.js';
import { FakeDocument, FakeElement, FakeStorage, FakeWindow } from '../../../viewer/tests/helpers/fake_dom.js';
import { fixture } from '../helpers/web_client.js';

const noListeners = { addEventListener: () => {}, dataset: {}, classList: { add: () => {}, remove: () => {} }, querySelector: () => ({}) };

async function pageGlobals() {
  const document = new FakeDocument();
  const data = new FakeElement('report-data');
  data.textContent = JSON.stringify({ snapshot: await readSnapshot([await fixture('practice.fit')]), language: 'en', names: ['Ana', ''] });
  document.page.set('report-data', data);
  ['theme-button', 'files'].forEach((id) => document.page.set(id, Object.assign(new FakeElement(id), noListeners)));
  document.querySelector = () => noListeners;
  document.querySelectorAll = () => [1];
  const window = Object.assign(new FakeWindow(), { localStorage: new FakeStorage() });
  Object.assign(globalThis, { document, window });
  return window;
}

test('every entry script starts its part of the page', async () => {
  const window = await pageGlobals();
  for (const entry of ['chrome_main', 'report_main', 'tips_main', 'upload_main', 'ads_main']) {
    await import(`../../public/js/${entry}.js`);
  }
  assert.equal(window.adsbygoogle.length, 1);
  delete globalThis.document;
  delete globalThis.window;
});
