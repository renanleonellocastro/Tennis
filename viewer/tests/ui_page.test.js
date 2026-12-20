// The report pages in both languages: every section, the names escaped, and the parts that depend on the match.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETUP_DETAILED, clearBits } from '../js/export/layout.js';
import { buildReport } from '../js/report/model.js';
import { CHARTS } from '../js/ui/charts.js';
import { makeContext } from '../js/ui/context.js';
import { reportHtml } from '../js/ui/page.js';
import { endingsSection } from '../js/ui/sections/endings.js';
import { pressureSection } from '../js/ui/sections/pressure.js';
import { serveSection } from '../js/ui/sections/serve.js';
import { fixtureReport, fixtureSnapshot } from './helpers/reports.js';

const CHART_WIDTH = 600;
const HOSTILE_NAME = '<img src=x>&';

function context(report, overrides = {}) {
  return makeContext({ report, language: 'en', names: ['Ana', 'Bia'], ...overrides });
}

function sectionIds(html) {
  return [...html.matchAll(/<section class="[^"]*" id="([\w-]+)"/g)].map((match) => match[1]);
}

function drawn(ctx) {
  return Object.values(CHARTS).map((draw) => draw(ctx, CHART_WIDTH)).join('');
}

test('a full match shows every card in reading order, the watch data under the name of its owner', () => {
  const html = reportHtml(context(fixtureReport('full_match')));
  assert.deepEqual(sectionIds(html), [
    'score', 'points', 'serve', 'pressure', 'clutch', 'endings', 'games', 'turns', 'love', 'runs', 'momentum', 'rhythm', 'court',
    'roles', 'movement', 'heart',
  ]);
  assert.match(html, /<b>Ana<\/b> won 7-6\(7-0\) 6-0/);
  assert.match(html, /won<\/span>/);
  assert.match(html, /from the watch of Ana only/);
  assert.equal([...html.matchAll(/class="badge me"/g)].length, 5);
});

test('names typed by the person are escaped everywhere', () => {
  const ctx = context(fixtureReport('full_match'), { names: [HOSTILE_NAME, ''] });
  const html = reportHtml(ctx) + drawn(ctx);
  assert.ok(!html.includes('<img'));
  assert.match(html, /&lt;img src=x&gt;&amp;/);
  assert.match(html, /Opponent/);
});

test('the default names follow the language', () => {
  const html = reportHtml(context(fixtureReport('full_match'), { language: 'pt', names: ['', ' '] }));
  assert.match(html, /Eu x Adversário/);
  assert.match(html, /Relógio de Eu/);
});

test('each player gets at most three chips, up to two of them to improve', () => {
  const html = reportHtml(context(fixtureReport('detailed_match')));
  const lists = [...html.matchAll(/<ul class="chips"[^>]*>(.*?)<\/ul>/g)].map((match) => match[1]);
  assert.equal(lists.length, 2);
  assert.ok(lists.every((list) => [...list.matchAll(/class="chip /g)].length <= 3));
  assert.ok(lists.every((list) => [...list.matchAll(/class="chip bad"/g)].length <= 2));
});

test('a player with nothing that stands out gets no chips', () => {
  const report = { ...fixtureReport('full_match') };
  const zeros = (own) => Object.fromEntries(Object.keys(own).map((field) => [field, 0]));
  report.statistics = { ...report.statistics, me: zeros(report.statistics.me), opponent: zeros(report.statistics.opponent) };
  assert.ok(!reportHtml(context(report)).includes('class="verdicts"'));
});

test('the serve card draws aces and double faults as balls and the held service games as tiles', () => {
  const html = serveSection(context(fixtureReport('detailed_match')));
  assert.equal([...html.matchAll(/class="ball good"/g)].length, 17);
  assert.equal([...html.matchAll(/class="ball out"/g)].length, 16);
  assert.match(html, /Ana: 17 aces and 7 double faults/);
  assert.match(html, /17 aces · 7 double faults/);
  assert.match(html, /class="lost"/);
  assert.match(html, /class="token me"[^]*>A<\/text>/);
});

test('the serve card says none for a rate without attempts and skips tiles without service games', () => {
  const report = { ...fixtureReport('full_match'), games: [] };
  const statistics = structuredClone(report.statistics);
  Object.assign(statistics.me, { service_points: 0, first_serves_in: 0, aces: 1, double_faults: 1 });
  report.statistics = statistics;
  const html = serveSection(context(report));
  assert.match(html, />none</);
  assert.match(html, /1 ace · 1 double fault</);
  assert.ok(!html.includes('held-row'));
});

test('break points are balls, filled for each chance that went the way of the player', () => {
  const html = pressureSection(context(fixtureReport('detailed_match')));
  assert.match(html, /aria-label="Converted: 8 of 15"/);
  assert.equal([...html.matchAll(/<i class="me"><\/i>/g)].length, 8 + 3);
  assert.match(pressureSection(context(fixtureReport('full_match'))), /class="none">none/);
});

test('how points ended puts each kind of ending where it lands, one court per player', () => {
  const html = endingsSection(context(fixtureReport('detailed_match')));
  assert.equal([...html.matchAll(/class="sketch"/g)].length, 2);
  assert.equal([...html.matchAll(/class="ball net"/g)].length, 17);
  assert.equal([...html.matchAll(/class="ball out"/g)].length, 32);
  assert.match(html, /Balls of Ana: 17 winners in the corners, 17 aces, 17 errors in the net and 16 balls out/);
  assert.match(html, /59 points won/);
});

test('balls out land where they went and each court counts them by side; an older link says no side', () => {
  const ctx = context(fixtureReport('detailed_match'));
  const html = endingsSection(ctx);
  assert.match(html, /<p class="out-sides">Out: 5 long, 2 wide left, 5 wide right, 2 own side<\/p>/);
  assert.match(html, /<p class="out-sides">Out: 4 long, 3 wide left, 4 wide right, 3 own side<\/p>/);
  const portuguese = endingsSection(context(fixtureReport('detailed_match'), { language: 'pt' }));
  assert.match(portuguese, /Fora: 5 no fundo, 2 pela esquerda, 5 pela direita, 2 no mesmo lado/);
  const { outs, ...older } = fixtureSnapshot('detailed_match');
  assert.equal(outs.length, 149);
  const report = buildReport(older);
  assert.deepEqual(report.outSides.me, { long: 0, wide_left: 0, wide_right: 0, own_side: 0, unknown: 16 });
  assert.doesNotMatch(endingsSection(context(report)), /out-sides/);
  assert.equal([...endingsSection(context(report)).matchAll(/class="ball out"/g)].length, 32);
});

test('a match that stopped in the middle shows the open set, the missing entries and the tie break tiles', () => {
  const html = reportHtml(context(fixtureReport('detailed_match')));
  assert.match(html, /Match stopped at 7-6\(7-5\) 2-1/);
  assert.match(html, /<th scope="col">Now<\/th>/);
  assert.match(html, /2 entries of the point log did not reach the file/);
  assert.match(html, /<em>TB<\/em>/);
  assert.match(html, /no advantage/);
});

test('a match marked at the simple level explains why how points ended is missing', () => {
  const snapshot = fixtureSnapshot('full_match');
  const report = buildReport({ ...snapshot, setup: clearBits(SETUP_DETAILED, snapshot.setup) });
  const html = reportHtml(context(report));
  assert.match(html, /Recorded at the simple level/);
  assert.ok(!html.includes('ball-key good'));
});

test('a match saved before its first point shows only the activity', () => {
  const html = reportHtml(context(fixtureReport('empty_match')));
  assert.deepEqual(sectionIds(html), ['score']);
  assert.match(html, /No point was recorded/);
});

test('a practice shows its blocks, heart rate and no match parts', () => {
  const html = reportHtml(context(fixtureReport('practice'), { language: 'pt' }));
  assert.deepEqual(sectionIds(html), ['score', 'blocks', 'heart']);
  assert.match(html, /69%<\/b><span>de acerto em 13 golpes, 2 blocos/);
  assert.match(html, /Bloco 1: 8 acertos, 2 erros, 80% de acerto/);
});

test('a practice without counted shots and without times still shows its blocks', () => {
  const snapshot = { ...fixtureSnapshot('practice'), blocks: [[0, 0, null, null, null]] };
  const html = reportHtml(context(buildReport(snapshot)));
  assert.match(html, /0%<\/b><span>success over 0 shots, 1 block/);
});

test('the charts draw the points, the heart rate and the court', () => {
  const ctx = context(fixtureReport('full_match'));
  const [momentum, heart, court] = [CHARTS.momentum(ctx, CHART_WIDTH), CHARTS.heart(ctx, CHART_WIDTH), CHARTS.court(ctx, CHART_WIDTH)];
  assert.match(momentum, /aria-label="Point difference, point by point; Ana ended \d+ points ahead"/);
  assert.match(momentum, /Set 2/);
  assert.match(heart, /class="hr-line"/);
  assert.match(court, /heat map of where Ana stood on both ends/);
  assert.match(court, /class="heat-12"/);
});

test('the court card tells the share of time in each zone', () => {
  const html = reportHtml(context(fixtureReport('full_match')));
  assert.match(html, /<ul class="zones"><li><b class="num">\d+%<\/b><span>behind the baseline/);
});

test('the heart chart of a match with heart rate on its points has a dot for each of them', () => {
  const ctx = context(fixtureReport('detailed_match'));
  const heart = CHARTS.heart(ctx, CHART_WIDTH);
  assert.match(heart, /class="dot me"/);
  assert.match(heart, /double fault/);
  assert.match(CHARTS.momentum(ctx, CHART_WIDTH), /Ana ahead by|Bia ahead by|Level/);
});

test('a level ending and a player never ahead are told as such', () => {
  const report = { ...fixtureReport('full_match') };
  report.points = report.points.slice(0, 2).map((point, index) => ({ ...point, winner: index === 0 ? 'opponent' : 'me' }));
  const ctx = context(report);
  assert.match(CHARTS.momentum(ctx, CHART_WIDTH), /level at the end/);
  assert.match(reportHtml(ctx), /class="num me">0<\/b><span>best lead, Ana/);
});

test('a practice heart chart has no set bands and no dots', () => {
  const heart = CHARTS.heart(context(fixtureReport('practice')), CHART_WIDTH);
  assert.ok(!heart.includes('band-set'));
  assert.ok(!heart.includes('class="dot'));
});

test('a match with only a first fault has no games and no flow to draw', () => {
  const report = { ...fixtureReport('detailed_match') };
  report.points = report.points.filter((point) => point.winner === null).slice(0, 1);
  report.games = [];
  assert.deepEqual(sectionIds(reportHtml(context(report))), ['score', 'serve', 'second-serve', 'return', 'pressure', 'endings', 'heart']);
});

test('errors at the level of the other player are told as even', () => {
  const report = { ...fixtureReport('full_match') };
  const statistics = structuredClone(report.statistics);
  Object.assign(statistics.me, { errors_out: 5, winners: 0, aces: 0, points_won: 10, first_serves_in: 0 });
  Object.assign(statistics.opponent, { errors_out: 5, winners: 0, aces: 0, points_won: 10, first_serves_in: 0 });
  report.statistics = statistics;
  assert.match(reportHtml(context(report)), /<li class="chip even"><i aria-hidden="true">=<\/i>Balls out: 5/);
});

test('a distance reads in meters under a kilometer and in kilometers above it', () => {
  const report = fixtureReport('practice');
  assert.match(reportHtml(context(report)), /35<small>m<\/small>/);
  const longer = { ...report, activity: { ...report.activity, distanceM: 1876 } };
  assert.match(reportHtml(context(longer)), /1.9<small>km<\/small>/);
});
