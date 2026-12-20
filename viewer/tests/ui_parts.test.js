// The small parts of the page: escaping, formats, SVG helpers, the landing, the names, the share panel and tips.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExportError } from '../js/export/export_error.js';
import { LANGUAGES } from '../js/i18n/languages.js';
import { otherKey } from '../js/ui/context.js';
import { createFormat, minutesAndSeconds } from '../js/ui/format.js';
import { escapeHtml } from '../js/ui/html.js';
import { errorBox, landingSection } from '../js/ui/sections/landing.js';
import { namesSection } from '../js/ui/sections/names.js';
import { shareSection } from '../js/ui/sections/share.js';
import { element, linePath, linearScale, niceStep, niceTicks, stepAreaPath } from '../js/ui/svg.js';
import { TipView } from '../js/ui/tips.js';
import { FakeElement, FakeWindow } from './helpers/fake_dom.js';

const { en, pt } = LANGUAGES;

test('markup characters are escaped', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});

test('numbers, durations and dates follow the language', () => {
  const format = createFormat('pt-BR');
  assert.equal(format.number(2789), '2.789');
  assert.equal(format.percent(0.976), '98%');
  assert.equal(format.km(1876), '1,9');
  assert.equal(format.minutes(3431), '57');
  assert.equal(format.date('2026-12-19T16:15:04+00:00'), '19/12/2026');
  assert.equal(format.date(null), '');
  assert.deepEqual(minutesAndSeconds(200.4), { minutes: 3, seconds: 20 });
});

test('the other player key', () => {
  assert.equal(otherKey('me'), 'opponent');
  assert.equal(otherKey('opponent'), 'me');
});

test('scales map straight lines and an empty domain stays finite', () => {
  assert.equal(linearScale([0, 10], [0, 100])(5), 50);
  assert.equal(linearScale([3, 3], [0, 100])(3), 0);
});

test('axis steps are round numbers that cover the span', () => {
  assert.equal(niceStep(77, 4), 20);
  assert.equal(niceStep(9, 2), 5);
  assert.deepEqual(niceTicks(-1, 7, 4), { domain: [-2, 8], ticks: [-2, 0, 2, 4, 6, 8] });
  assert.deepEqual(niceTicks(5, 5, 4).ticks, [5]);
});

test('paths are written in pixels with one decimal', () => {
  assert.equal(linePath([[0, 0], [1.26, 2]]), 'M0,0L1.3,2');
  assert.equal(stepAreaPath([[0, 5], [2, 3]], 5), 'M0,5L0,5L2,5L2,3L2,5Z');
});

test('an SVG element leaves out empty attributes and writes the others as given', () => {
  assert.equal(element('rect', { x: 1, y: null, z: undefined, 'data-tip': '&lt;b&gt;' }), '<rect x="1" data-tip="&lt;b&gt;"></rect>');
});

test('the landing explains the file and shows the reading state', () => {
  const html = landingSection(pt, { error: null, isBusy: true });
  assert.match(html, /Exportar original/);
  assert.match(html, /Lendo o arquivo/);
  assert.match(html, /accept=".fit,.zip" multiple/);
});

test('an error names the file, escaped, in the language of the page', () => {
  const html = errorBox(en, new ExportError('notMatch', { file: '<x>.fit' }));
  assert.match(html, /&lt;x&gt;.fit holds no match/);
  assert.match(errorBox(en, new ExportError('badLink')), /damaged or incomplete/);
  assert.match(errorBox(en, new ExportError('somethingNew')), /Something went wrong/);
  assert.equal(errorBox(en, null), '');
});

test('the names section has one field for a practice and two for a match', () => {
  assert.equal([...namesSection(en, ['A"b', ''], true).matchAll(/<input/g)].length, 2);
  assert.match(namesSection(en, ['A"b'], false), /value="A&quot;b"/);
  assert.equal([...namesSection(en, [''], false).matchAll(/<input/g)].length, 1);
});

test('the share panel warns what the link shows and offers the link once it exists', () => {
  const ctx = { t: en, names: { me: 'Ana' } };
  assert.match(shareSection(ctx, null), /with the heart rate of Ana and the court map/);
  assert.ok(!shareSection(ctx, null).includes('share-link'));
  assert.match(shareSection(ctx, 'https://x.test/#r=a&b'), /value="https:\/\/x.test\/#r=a&amp;b"/);
});

test('a tip sits above its anchor, inside the window, or below it near the top', () => {
  const box = new FakeElement('tip');
  const tips = new TipView(box, new FakeWindow());
  const target = new FakeElement('dot', { 'data-tip': '<b>Point 1</b>' });
  tips.show(target, { clientX: 380, clientY: 200 });
  assert.deepEqual([box.innerHTML, box.hidden, box.style.left, box.style.top], ['<b>Point 1</b>', false, '282px', '148px']);
  tips.show(target, { clientX: 0, clientY: 10 });
  assert.deepEqual([box.style.left, box.style.top], ['8px', '22px']);
  tips.show(target, null);
  assert.deepEqual([box.style.left, box.style.top], ['10px', '248px']);
  tips.hide();
  assert.equal(box.hidden, true);
});
