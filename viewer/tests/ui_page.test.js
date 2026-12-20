// The report pages in both languages: every section, the names escaped, and the parts that depend on the match.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETUP_DETAILED, clearBits } from '../js/export/layout.js';
import { buildReport } from '../js/report/model.js';
import { CHARTS } from '../js/ui/charts.js';
import { makeContext } from '../js/ui/context.js';
import { reportHtml } from '../js/ui/page.js';
import { COURT_MODES } from '../js/ui/sections/court.js';
import { fixtureReport, fixtureSnapshot } from './helpers/reports.js';

const CHART_WIDTH = 600;
const HOSTILE_NAME = '<img src=x>&';

function context(report, overrides = {}) {
  return makeContext({ report, language: 'en', names: ['Ana', 'Bia'], courtMode: COURT_MODES.folded, ...overrides });
}

function sectionIds(html) {
  return [...html.matchAll(/<section class="[^"]*" id="([\w-]+)"/g)].map((match) => match[1]);
}

function drawn(ctx) {
  return Object.values(CHARTS).map((draw) => draw(ctx, CHART_WIDTH)).join('');
}

test('a full match shows every section in reading order', () => {
  const html = reportHtml(context(fixtureReport('full_match')));
  assert.deepEqual(sectionIds(html), ['score', 'verdicts', 'compare', 'origin', 'games', 'momentum', 'heart', 'court']);
  assert.match(html, /<b>Ana<\/b> won in straight sets, 7-6\(7-0\) 6-0/);
  assert.match(html, /won<\/span>/);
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
});

test('a match that stopped in the middle shows the open set, the missing entries and the tie break tiles', () => {
  const html = reportHtml(context(fixtureReport('detailed_match')));
  assert.match(html, /stopped at 7-6\(7-5\) 2-1/);
  assert.match(html, /<th scope="col">Now<\/th>/);
  assert.match(html, /2 entries of the point log did not reach the file/);
  assert.match(html, /<em>TB<\/em>/);
  assert.match(html, /no advantage/);
});

test('a match marked at the simple level explains why how points ended is missing', () => {
  const snapshot = fixtureSnapshot('full_match');
  const report = buildReport({ ...snapshot, setup: clearBits(SETUP_DETAILED, snapshot.setup) });
  const html = reportHtml(context(report));
  assert.match(html, /recorded at the simple level/);
  assert.ok(!html.includes('Winners and aces'));
});

test('a match saved before its first point shows only the activity', () => {
  const html = reportHtml(context(fixtureReport('empty_match')));
  assert.deepEqual(sectionIds(html), ['score']);
  assert.match(html, /No point was recorded/);
});

test('a practice shows its blocks, heart rate and no match parts', () => {
  const html = reportHtml(context(fixtureReport('practice'), { language: 'pt' }));
  assert.deepEqual(sectionIds(html), ['score', 'blocks', 'heart']);
  assert.match(html, /2 blocos, 13 golpes, <b>69%<\/b>/);
  assert.match(html, /Bloco 1: 8 acertos, 2 erros, 80% de acerto/);
});

test('a practice without counted shots and without times still shows its blocks', () => {
  const snapshot = { ...fixtureSnapshot('practice'), blocks: [[0, 0, null, null, null]] };
  const html = reportHtml(context(buildReport(snapshot)));
  assert.match(html, /1 block, 0 shots, <b>0%<\/b>/);
});

test('the charts draw the points, the heart rate and the court', () => {
  const ctx = context(fixtureReport('full_match'));
  const [momentum, heart, court] = [CHARTS.momentum(ctx, CHART_WIDTH), CHARTS.heart(ctx, CHART_WIDTH), CHARTS.court(ctx, CHART_WIDTH)];
  assert.match(momentum, /aria-label="Point difference, point by point; Ana ended \d+ points ahead"/);
  assert.match(momentum, /Set 2/);
  assert.match(heart, /class="hr-line"/);
  assert.match(court, /Side of Ana/);
  assert.match(court, /Behind the baseline/);
});

test('the court as recorded has both ends and one tip', () => {
  const court = CHARTS.court(context(fixtureReport('full_match'), { courtMode: COURT_MODES.raw }), CHART_WIDTH);
  assert.match(court, /One end/);
  assert.equal([...court.matchAll(/class="hit"/g)].length, 1);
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
  assert.match(reportHtml(ctx), /Ana was never ahead/);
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
  assert.deepEqual(sectionIds(reportHtml(context(report))), ['score', 'verdicts', 'compare', 'origin', 'heart']);
});

test('errors at the level of the other player are told as even', () => {
  const report = { ...fixtureReport('full_match') };
  const statistics = structuredClone(report.statistics);
  Object.assign(statistics.me, { errors_out: 5, winners: 0, aces: 0, points_won: 10, first_serves_in: 0 });
  Object.assign(statistics.opponent, { errors_out: 5, winners: 0, aces: 0, points_won: 10, first_serves_in: 0 });
  report.statistics = statistics;
  assert.match(reportHtml(context(report)), /Errors out at the level of Ana: 5 to 5/);
});

test('a distance reads in meters under a kilometer and in kilometers above it', () => {
  const report = fixtureReport('practice');
  assert.match(reportHtml(context(report)), /35<small>m<\/small>/);
  const longer = { ...report, activity: { ...report.activity, distanceM: 1876 } };
  assert.match(reportHtml(context(longer)), /1.9<small>km<\/small>/);
});
