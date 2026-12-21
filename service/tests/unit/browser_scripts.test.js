// The scripts of the pages, on a small stand in for the browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSnapshot } from '../../src/adapters/fit/snapshot_reader.js';
import { AdUnits } from '../../public/js/ad_units.js';
import { ReportCharts } from '../../public/js/report_charts.js';
import { ThemeSwitch } from '../../public/js/theme_switch.js';
import { TipBinder } from '../../public/js/tip_binder.js';
import { UploadForm } from '../../public/js/upload_form.js';
import { FakeDocument, FakeElement, FakeStorage, FakeWindow } from '../../../viewer/tests/helpers/fake_dom.js';
import { fixture } from '../helpers/web_client.js';

/** An element that also takes listeners, as buttons, forms and the drop zone do. */
class EventfulElement extends FakeElement {
  constructor(id, attributes) {
    super(id, attributes);
    this.listeners = new Map();
    this.classList = new ClassList();
  }

  addEventListener(type, listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  async dispatch(type, fields = {}) {
    const event = { type, isDefaultPrevented: false, preventDefault() { this.isDefaultPrevented = true; }, ...fields };
    await Promise.all((this.listeners.get(type) ?? []).map((listener) => listener(event)));
    return event;
  }
}

class ClassList {
  constructor() {
    this.names = new Set();
  }

  add(name) {
    this.names.add(name);
  }

  remove(name) {
    this.names.delete(name);
  }
}

function themeButton(document) {
  const button = new EventfulElement('theme-button', { 'data-light': 'Light', 'data-dark': 'Dark' });
  document.page.set('theme-button', button);
  return button;
}

class RefusingStorage {
  getItem() {
    throw new Error('denied');
  }

  setItem() {
    throw new Error('denied');
  }
}

test('the theme follows the system until chosen, and the choice is saved', async () => {
  const document = new FakeDocument();
  const button = themeButton(document);
  const storage = new FakeStorage();
  new ThemeSwitch({ document, window: new FakeWindow({ prefersDark: true }), storage }).start();
  assert.equal(button.textContent, 'Light');
  await button.dispatch('click');
  assert.deepEqual([document.documentElement.dataset.theme, storage.getItem('tennis-viewer-theme'), button.textContent], ['light', 'light', 'Dark']);
});

test('a saved theme is applied at once, and a refusing storage is ignored', async () => {
  const saved = new FakeDocument();
  themeButton(saved);
  new ThemeSwitch({ document: saved, window: new FakeWindow(), storage: new FakeStorage({ 'tennis-viewer-theme': 'dark' }) }).start();
  assert.equal(saved.documentElement.dataset.theme, 'dark');
  const refused = new FakeDocument();
  const button = themeButton(refused);
  new ThemeSwitch({ document: refused, window: new FakeWindow(), storage: new RefusingStorage() }).start();
  await button.dispatch('click');
  assert.equal(refused.documentElement.dataset.theme, 'dark');
});

test('a tip shows for an element with details and hides otherwise or on Escape', async () => {
  const document = new FakeDocument();
  new TipBinder({ document, window: new FakeWindow() }).start();
  const tip = document.getElementById('tip');
  const dot = new FakeElement('dot', { 'data-tip': 'Nov 17: 43%' });
  await document.dispatch('pointerover', { target: dot, clientX: 10, clientY: 10 });
  assert.equal(tip.hidden, false);
  await document.dispatch('keydown', { key: 'Enter' });
  assert.equal(tip.hidden, false);
  await document.dispatch('keydown', { key: 'Escape' });
  assert.equal(tip.hidden, true);
  await document.dispatch('focusin', { target: dot });
  await document.dispatch('click', { target: {} });
  assert.equal(tip.hidden, true);
});

test('the report charts are drawn into the boxes that have a width, again on resize', async () => {
  const snapshot = await readSnapshot([await fixture('match_1.fit')]);
  const document = new FakeDocument({ chartWidth: 340 });
  const data = new FakeElement('report-data');
  data.textContent = JSON.stringify({ snapshot, language: 'en', names: ['Ana', 'Bia'] });
  document.page.set('report-data', data);
  document.page.get('report').innerHTML = '<div id="chart-momentum"></div><div id="chart-heart"></div>';
  const window = new FakeWindow();
  new ReportCharts({ document, window }).start();
  assert.match(document.getElementById('chart-momentum').innerHTML, /<svg/);
  document.getElementById('chart-momentum').innerHTML = '';
  document.chartWidth = 0;
  await window.dispatch('resize');
  assert.match(document.getElementById('chart-momentum').innerHTML, /<svg/);
});

function uploadDocument() {
  const document = new FakeDocument();
  const zone = new EventfulElement('zone');
  const button = new EventfulElement('submit');
  const form = Object.assign(new EventfulElement('form', { 'data-busy': 'Reading...' }), { querySelector: () => button });
  ['files', 'chosen'].forEach((id) => document.page.set(id, new EventfulElement(id)));
  document.querySelector = (selector) => (selector === '[data-upload]' ? form : zone);
  return { document, zone, form, button };
}

test('dropped or chosen files are listed and the button shows it is busy on submit', async () => {
  const { document, zone, form, button } = uploadDocument();
  new UploadForm({ document }).start();
  const over = await zone.dispatch('dragover');
  assert.equal(over.isDefaultPrevented, true);
  assert.equal(zone.classList.names.has('over'), true);
  await zone.dispatch('dragleave');
  assert.equal(zone.classList.names.has('over'), false);
  await zone.dispatch('drop', { dataTransfer: { files: [{ name: 'a.fit' }, { name: 'b.zip' }] } });
  assert.equal(document.getElementById('chosen').textContent, 'a.fit, b.zip');
  document.getElementById('files').files = [{ name: 'c.fit' }];
  await document.getElementById('files').dispatch('change');
  assert.equal(document.getElementById('chosen').textContent, 'c.fit');
  await form.dispatch('submit');
  assert.deepEqual([button.disabled, button.textContent], [true, 'Reading...']);
});

test('each ad unit of the page is filled once', () => {
  const units = [1, 2];
  const document = { querySelectorAll: () => units };
  const window = {};
  new AdUnits({ document, window }).start();
  assert.equal(window.adsbygoogle.length, 2);
  new AdUnits({ document, window }).start();
  assert.equal(window.adsbygoogle.length, 4);
});
