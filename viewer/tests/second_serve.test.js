// The second serve and return cards: their numbers against a count made from the points themselves, on a long
// synthetic match full of second serves, and when they show, tag a small sample or stay out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasSecondServes, isSmallSample, returnFacts, secondServeFacts } from '../js/report/second_serve.js';
import { makeContext } from '../js/ui/context.js';
import { reportHtml } from '../js/ui/page.js';
import { returnSection, secondServeSection } from '../js/ui/sections/second_serve.js';
import { fixtureReport, SECOND_SERVE_SCRIPT, scriptReport } from './helpers/reports.js';

const SMALL = 4;

function context(report, language = 'en') {
  return makeContext({ report, language, names: ['Ana', 'Bia'] });
}

/** The points played after a first fault, found by walking the entries: the one before each was a fault. */
function secondServePoints(report) {
  return report.points.filter((point, index) => point.winner !== null && report.points[index - 1]?.winner === null);
}

function counted(report, server) {
  const points = secondServePoints(report).filter((point) => point.server === server);
  const lost = (point) => point.winner !== server;
  return { hit: points.length, won: points.length - points.filter(lost).length, doubleFaults: points.filter((point) => point.isDoubleFault).length };
}

/** Statistics with the given counters for both players on top of the detailed fixture. */
function withCounts(me, opponent) {
  const report = fixtureReport('detailed_match');
  const statistics = structuredClone(report.statistics);
  Object.assign(statistics.me, me);
  Object.assign(statistics.opponent, opponent);
  return { ...report, statistics };
}

test('the synthetic match has many second serves and the facts match a count from the points', () => {
  const report = scriptReport(SECOND_SERVE_SCRIPT);
  for (const key of ['me', 'opponent']) {
    const facts = secondServeFacts(report.statistics, key);
    const points = counted(report, key);
    assert.ok(points.hit > 40);
    assert.deepEqual([facts.won.of, facts.won.count, facts.doubleFaults.count], [points.hit, points.won, points.doubleFaults]);
    assert.equal(facts.inside.count + facts.doubleFaults.count, points.hit);
  }
});

test('the return of a player mirrors the serve of the other', () => {
  const report = scriptReport(SECOND_SERVE_SCRIPT);
  const theirs = report.statistics.opponent;
  const mine = returnFacts(report.statistics, 'me');
  assert.deepEqual(mine.second, { count: theirs.second_serve_points - theirs.second_serve_points_won, of: theirs.second_serve_points, value: mine.second.value });
  assert.equal(mine.first.of, theirs.first_serves_in);
  assert.equal(secondServeFacts(report.statistics, 'opponent').won.count + mine.second.count, mine.second.of);
});

test('a sample under five serves is small, none at all is not', () => {
  assert.equal(isSmallSample({ count: 1, of: SMALL }), true);
  assert.equal(isSmallSample({ count: 0, of: 0 }), false);
  assert.equal(isSmallSample({ count: 3, of: 5 }), false);
  assert.equal(secondServeFacts(withCounts({ second_serve_points: 0 }, {}).statistics, 'me').won.value, null);
});

test('the cards come right after the serve and show every rate with its meter', () => {
  const ctx = context(scriptReport(SECOND_SERVE_SCRIPT));
  const ids = [...reportHtml(ctx).matchAll(/<section class="card[^"]*" id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ids.slice(ids.indexOf('serve'), ids.indexOf('serve') + 4), ['serve', 'second-serve', 'return', 'pressure']);
  const html = secondServeSection(ctx);
  assert.match(html, /2nd serve in/);
  assert.match(html, /<span class="pips" role="img" aria-label="Double faults">(<i class="(df)?"><\/i>){10}<\/span>/);
  assert.ok(!html.includes('small sample'));
  assert.match(returnSection(ctx), /Returning 2nd serve/);
});

test('a player with few second serves gets a small sample tag, and one with none shows none', () => {
  const report = withCounts({ second_serve_points: 2, double_faults: 1, second_serve_points_won: 0 }, { second_serve_points: 0, second_serve_points_won: 0, double_faults: 0 });
  const html = secondServeSection(context(report, 'pt'));
  assert.equal([...html.matchAll(/class="sample">poucos dados/g)].length, 1);
  assert.match(html, /<b class="num opp">nenhum<\/b>/);
  assert.match(html, /<b class="num me">2<\/b><span>segundos saques/);
  assert.match(secondServeSection(context(withCounts({ second_serve_points: 1, double_faults: 0 }, {}))), /<b class="num me">1<\/b><span>second serve</);
  assert.equal([...returnSection(context(report)).matchAll(/small sample/g)].length, 1);
});

test('without any second serve both cards stay out', () => {
  const report = withCounts({ second_serve_points: 0 }, { second_serve_points: 0 });
  assert.equal(hasSecondServes(report.statistics), false);
  assert.equal(secondServeSection(context(report)) + returnSection(context(report)), '');
  assert.equal(hasSecondServes(fixtureReport('detailed_match').statistics), true);
});
