// The page glue on a fake browser: opening files and links, names, language, theme, sharing and tips.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeShare, encodeShare } from '../js/report/share.js';
import { STORAGE_KEYS, ViewerApp, safeStorage } from '../js/ui/app.js';
import { FakeClipboard, FakeDocument, FakeElement, FakeStorage, FakeWindow } from './helpers/fake_dom.js';
import { browserFile, fixtureFiles, fixtureSnapshot } from './helpers/reports.js';
import { deflatedEntry, zipArchive } from './helpers/zip_writer.js';

const CHART_WIDTH = 500;

async function zipOf(name, bytes) {
  return zipArchive([await deflatedEntry(name, bytes)]);
}

function setup({ hash = '', languages = ['en-US'], stored = {}, clipboard = new FakeClipboard(), prefersDark = false } = {}) {
  const document = new FakeDocument({ chartWidth: CHART_WIDTH });
  const window = new FakeWindow({ hash, languages, prefersDark });
  const storage = new FakeStorage(stored);
  const app = new ViewerApp({ document, window, storage, clipboard });
  return { app, document, window, storage, clipboard, html: (id) => document.getElementById(id).innerHTML };
}

function fileInput(files) {
  const input = new FakeElement('file-input');
  input.id = 'file-input';
  input.files = files;
  return input;
}

function fixtureInput(name) {
  return fileInput(fixtureFiles(name).map((file) => browserFile(file.name, file.bytes)));
}

function actionButton(action, attributes = {}) {
  return new FakeElement('', { 'data-action': action, ...attributes });
}

async function started(options) {
  const parts = setup(options);
  await parts.app.start();
  return parts;
}

test('without a link the page opens on the landing, in the language of the browser', async () => {
  const { document, html } = await started({ languages: ['pt-BR'] });
  assert.match(html('landing'), /Solte aqui o arquivo/);
  assert.equal(document.documentElement.lang, 'pt-BR');
  assert.equal(document.title, 'Relatório da partida de tênis');
  assert.equal(html('report'), '');
  assert.equal(document.getElementById('language-button').textContent, 'English');
});

test('a dropped match file opens its report with charts and clears the address', async () => {
  const { document, window, html } = await started();
  await document.dispatch('change', { target: fixtureInput('full_match') });
  assert.match(html('report'), /Me<\/b> won 7-6/);
  assert.match(html('names'), /id="name-1"/);
  assert.match(html('chart-momentum'), /<svg/);
  assert.match(html('chart-court'), /<svg/);
  assert.deepEqual(window.history.states, ['/Tennis/']);
  assert.equal(html('landing'), '');
});

test('a zip from Garmin Connect is opened like the file inside it', async () => {
  const { document, html } = await started();
  const { bytes } = fixtureFiles('practice')[0];
  await document.dispatch('drop', { dataTransfer: { files: [browserFile('activity.zip', await zipOf('practice.fit', bytes))] } });
  assert.match(html('report'), /Practice/);
  assert.ok(!html('names').includes('name-1'));
});

test('files that are not a report show why, in the language of the page', async () => {
  const { document, html } = await started();
  await document.dispatch('change', { target: fixtureInput('other_app') });
  assert.match(html('landing'), /not recorded by the Tennis app/);
  await document.dispatch('change', { target: fileInput([browserFile('notes.txt', new Uint8Array(1))]) });
  assert.match(html('landing'), /notes.txt is not a .fit or .zip file/);
  await document.dispatch('change', { target: fileInput([{ name: 'x.fit', arrayBuffer: async () => { throw new Error('gone'); } }]) });
  assert.match(html('landing'), /Something went wrong/);
});

test('a change without files and a drop without files do nothing', async () => {
  const { document, html } = await started();
  const before = html('landing');
  await document.dispatch('change', { target: fileInput([]) });
  await document.dispatch('change', { target: new FakeElement('other') });
  const drop = await document.dispatch('drop', {});
  const dragOver = await document.dispatch('dragover', {});
  assert.equal(html('landing'), before);
  assert.ok(drop.isDefaultPrevented && dragOver.isDefaultPrevented);
});

test('a shared link opens its report with the names it carries', async () => {
  const hash = await encodeShare(fixtureSnapshot('full_match'), ['Ana', 'Bia']);
  const { html } = await started({ hash });
  assert.match(html('report'), /Ana x Bia/);
  assert.match(html('names'), /value="Ana"/);
});

test('a damaged link says so on the landing', async () => {
  const { html } = await started({ hash: '#r=AAAA' });
  assert.match(html('landing'), /damaged or incomplete/);
});

test('a link pasted into the open page opens it, and other address changes are ignored', async () => {
  const { window, html } = await started();
  window.location.hash = '#top';
  await window.dispatch('hashchange');
  assert.equal(html('report'), '');
  window.location.hash = await encodeShare(fixtureSnapshot('practice'), ['Ana', '']);
  await window.dispatch('hashchange');
  assert.match(html('report'), /Practice/);
});

test('typing a name redraws the report and drops the old link', async () => {
  const { app, document, html } = await started();
  await document.dispatch('change', { target: fixtureInput('full_match') });
  await document.dispatch('click', { target: actionButton('share') });
  const field = new FakeElement('name-0', { 'data-name': '0' });
  field.value = 'Zoe';
  await document.dispatch('input', { target: field });
  await document.dispatch('input', { target: new FakeElement('search') });
  assert.match(html('report'), /Zoe x Opponent/);
  assert.equal(app.state.link, null);
  assert.ok(!html('share').includes('share-link'));
});

test('the share link carries the report, shows in the address and is copied', async () => {
  const { document, window, clipboard, html } = await started();
  await document.dispatch('change', { target: fixtureInput('full_match') });
  await document.dispatch('click', { target: actionButton('share') });
  assert.match(html('share'), /id="share-link"[^>]*value="https:\/\/example.test\/Tennis\/#r=/);
  assert.match(window.history.states.at(-1), /^\/Tennis\/#r=/);
  await document.dispatch('click', { target: actionButton('copy-link') });
  assert.match(clipboard.text, /^https:\/\/example.test\/Tennis\/#r=/);
  assert.equal(document.getElementById('copy-status').textContent, 'Copied');
});

test('when copying is refused the link is selected for copying by hand', async () => {
  const { document } = await started({ clipboard: new FakeClipboard({ isAllowed: false }) });
  await document.dispatch('change', { target: fixtureInput('practice') });
  await document.dispatch('click', { target: actionButton('share') });
  await document.dispatch('click', { target: actionButton('copy-link') });
  assert.equal(document.getElementById('share-link').isSelected, true);
  assert.match(document.getElementById('copy-status').textContent, /select the link/);
});

test('a shared link opens in the language it was made in, whatever the browser prefers', async () => {
  const hash = await encodeShare(fixtureSnapshot('full_match'), ['Renan', 'Luiz'], 'pt');
  const { document, storage, html } = await started({ hash, languages: ['en-US'] });
  assert.match(html('report'), /Relógio de Renan/);
  assert.equal(document.documentElement.lang, 'pt-BR');
  assert.equal(storage.getItem(STORAGE_KEYS.language), null);
});

test('a link made before links carried a language opens in the language of the browser', async () => {
  const hash = await encodeShare(fixtureSnapshot('full_match'), ['Ana', 'Bia'], undefined);
  const { html } = await started({ hash, languages: ['en-US'] });
  assert.match(html('report'), /Watch of Ana/);
});

test('a link carries the language of the page, and switching the language drops the old link', async () => {
  const { app, document } = await started({ languages: ['pt-BR'] });
  await document.dispatch('change', { target: fixtureInput('full_match') });
  await document.dispatch('click', { target: actionButton('share') });
  const shared = await decodeShare(app.state.link.slice(app.state.link.indexOf('#')));
  assert.equal(shared.language, 'pt');
  await document.dispatch('click', { target: actionButton('language') });
  assert.equal(app.state.link, null);
});

test('the language switch changes every text and is remembered', async () => {
  const { document, storage, html } = await started();
  await document.dispatch('change', { target: fixtureInput('full_match') });
  await document.dispatch('click', { target: actionButton('language') });
  assert.match(html('report'), /Eu x Adversário/);
  assert.equal(storage.getItem(STORAGE_KEYS.language), 'pt');
});

test('the theme starts from the system, switches and is remembered', async () => {
  const { document, storage } = await started({ prefersDark: true });
  assert.equal(document.getElementById('theme-button').textContent, 'Light');
  await document.dispatch('click', { target: actionButton('theme') });
  assert.equal(document.documentElement.dataset.theme, 'light');
  assert.equal(storage.getItem(STORAGE_KEYS.theme), 'light');
  assert.equal(document.getElementById('theme-button').textContent, 'Dark');
});

test('a remembered theme is applied at start', async () => {
  const { document } = await started({ stored: { [STORAGE_KEYS.theme]: 'dark' } });
  assert.equal(document.documentElement.dataset.theme, 'dark');
  await document.dispatch('click', { target: actionButton('theme') });
  assert.equal(document.documentElement.dataset.theme, 'light');
});

test('opening another file goes back to the landing', async () => {
  const { document, html } = await started();
  await document.dispatch('change', { target: fixtureInput('practice') });
  await document.dispatch('click', { target: actionButton('open-another') });
  assert.match(html('landing'), /Drop the .fit or .zip file here/);
  assert.equal(html('report'), '');
});

test('the drop zone opens the file picker with Enter or Space, and Escape hides a tip', async () => {
  const { document } = await started();
  const zone = new FakeElement('', { 'data-drop': '' });
  const enter = await document.dispatch('keydown', { key: 'Enter', target: zone });
  await document.dispatch('keydown', { key: ' ', target: zone });
  await document.dispatch('keydown', { key: 'a', target: zone });
  await document.dispatch('keydown', { key: 'Enter', target: new FakeElement('') });
  assert.equal(document.getElementById('file-input').clicks, 2);
  assert.ok(enter.isDefaultPrevented);
  document.getElementById('tip').hidden = false;
  await document.dispatch('keydown', { key: 'Escape', target: zone });
  assert.equal(document.getElementById('tip').hidden, true);
});

test('pointing at, focusing or tapping a chart element shows its tip; anything else hides it', async () => {
  const { document } = await started();
  const tip = document.getElementById('tip');
  const dot = new FakeElement('', { 'data-tip': 'Point 3' });
  const child = new FakeElement('');
  child.parent = dot;
  await document.dispatch('pointerover', { target: child, clientX: 100, clientY: 200 });
  assert.deepEqual([tip.innerHTML, tip.hidden], ['Point 3', false]);
  await document.dispatch('focusin', { target: new FakeElement('') });
  assert.equal(tip.hidden, true);
  await document.dispatch('click', { target: dot });
  assert.equal(tip.hidden, false);
  await document.dispatch('pointerover', { target: { nodeName: '#text' } });
  assert.equal(tip.hidden, true);
});

test('resizing redraws the charts once there is a report', async () => {
  const { document, window, html } = await started();
  await window.dispatch('resize');
  assert.equal(document.getElementById('chart-heart'), null);
  await document.dispatch('change', { target: fixtureInput('practice') });
  document.getElementById('chart-heart').innerHTML = '';
  await window.dispatch('resize');
  assert.match(html('chart-heart'), /<svg/);
});

test('a storage that refuses access is treated as empty', () => {
  const refusing = { getItem: () => { throw new Error('private'); }, setItem: () => { throw new Error('private'); } };
  const storage = safeStorage(refusing);
  assert.equal(storage.get('key'), null);
  assert.doesNotThrow(() => storage.set('key', 'value'));
});

