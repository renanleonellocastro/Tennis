// The flow of the match: the running point difference, drawn as a step area above (owner) or below (opponent).
import { gameStarts, momentum, momentumFacts, setStarts } from '../../report/momentum.js';
import { CLASS_OF } from '../context.js';
import { escapeHtml, joined } from '../html.js';
import { element, linearScale, niceTicks, round, stepAreaPath } from '../svg.js';

const HEIGHT = 260;
const MARGIN = Object.freeze({ top: 16, right: 12, bottom: 30, left: 34 });
const PIXELS_PER_X_TICK = 90;
const Y_TICKS = 5;

function frame(series, width) {
  const facts = momentumFacts(series);
  const { domain, ticks } = niceTicks(Math.min(-facts.theirBestLead, -1), Math.max(facts.myBestLead, 1), Y_TICKS);
  return {
    width,
    x: linearScale([0, series.length], [MARGIN.left, width - MARGIN.right]),
    y: linearScale(domain, [HEIGHT - MARGIN.bottom, MARGIN.top]),
    yTicks: ticks,
    xTicks: niceTicks(0, series.length, Math.max(2, Math.floor(width / PIXELS_PER_X_TICK))).ticks.filter((tick) => tick > 0 && tick <= series.length),
  };
}

function signedText(value) {
  return value > 0 ? `+${value}` : String(Math.abs(value));
}

function axes(chart, t) {
  const bottom = HEIGHT - MARGIN.bottom;
  const xLabels = joined(chart.xTicks, (tick) => element('text', { x: round(chart.x(tick)), y: bottom + 18, 'text-anchor': 'middle' }, t.pointAxis(tick)));
  const yLabels = joined(chart.yTicks, (tick) => element('text', { x: MARGIN.left - 6, y: round(chart.y(tick)) + 4, 'text-anchor': 'end' }, signedText(tick)));
  return `<g class="axis">${xLabels}${yLabels}</g>`;
}

function separators(chart, series, t) {
  const line = (item, className) => element('line', { class: className, x1: round(chart.x(item.index - 1)), x2: round(chart.x(item.index - 1)), y1: MARGIN.top, y2: HEIGHT - MARGIN.bottom });
  const games = joined(gameStarts(series), (item) => line(item, 'grid'));
  const sets = setStarts(series);
  const labels = sets.length === 0 ? '' : joined([{ index: 1, set: 1 }, ...sets], (item) =>
    element('text', { class: 'mark', x: round(chart.x(item.index - 1)) + 5, y: MARGIN.top + 4 }, t.setMark(item.set)));
  return games + joined(sets, (item) => line(item, 'setline')) + labels;
}

function areas(chart, series, id) {
  const zero = round(chart.y(0));
  const path = stepAreaPath([[chart.x(0), zero], ...series.map((item) => [chart.x(item.index), chart.y(item.difference)])], zero);
  const clips = element('clipPath', { id: `${id}-up` }, element('rect', { x: 0, y: 0, width: chart.width, height: zero }))
    + element('clipPath', { id: `${id}-down` }, element('rect', { x: 0, y: zero, width: chart.width, height: HEIGHT }));
  const fills = element('path', { d: path, class: 'fill-me', 'clip-path': `url(#${id}-up)` }) + element('path', { d: path, class: 'fill-opp', 'clip-path': `url(#${id}-down)` });
  return `<defs>${clips}</defs>${fills}${element('line', { class: 'zero', x1: MARGIN.left, x2: chart.width - MARGIN.right, y1: zero, y2: zero })}`;
}

function aheadLabels(chart, names, t) {
  const zero = chart.y(0);
  const x = chart.width - MARGIN.right;
  return element('text', { class: 'ahead me', x, y: round(zero - 6), 'text-anchor': 'end' }, t.ahead(names.me))
    + element('text', { class: 'ahead opp', x, y: round(zero + 16), 'text-anchor': 'end' }, t.ahead(names.opponent));
}

function standing(item, { t, names }) {
  if (item.difference === 0) {
    return t.standingLevel;
  }
  return t.standingAhead({ leader: names[item.difference > 0 ? 'me' : 'opponent'], lead: Math.abs(item.difference) });
}

function pointTip(item, ctx) {
  const { t, names } = ctx;
  const ending = item.isDoubleFault ? t.endingWords.double_fault : t.endingWords[item.ending] ?? '';
  const outcome = t.pointWonBy({ winner: names[item.winner], ending });
  return t.pointDetails({ number: item.index, set: item.set, game: item.game, server: names[item.server], isBreakPoint: item.isBreakPoint, outcome, standing: standing(item, ctx) });
}

/** One invisible column per point, so pointing anywhere above a point shows it. */
function hitAreas(chart, series, ctx) {
  const step = chart.x(1) - chart.x(0);
  return joined(series, (item) => element('rect', {
    class: 'hit', x: round(chart.x(item.index) - step), y: 0, width: round(step), height: HEIGHT, 'data-tip': escapeHtml(pointTip(item, ctx)),
    'data-x': round(chart.x(item.index)), 'data-y': round(chart.y(item.difference)),
  }));
}

function chartLabel(series, { t, names }) {
  const final = series.at(-1).difference;
  const leader = final === 0 ? null : names[final > 0 ? 'me' : 'opponent'];
  return t.momentumLabel({ leader, lead: Math.abs(final) });
}

export function momentumChart(ctx, width) {
  const series = momentum(ctx.report.points);
  const chart = frame(series, width);
  const body = separators(chart, series, ctx.t) + areas(chart, series, 'momentum') + axes(chart, ctx.t) + aheadLabels(chart, ctx.names, ctx.t) + hitAreas(chart, series, ctx);
  return element('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, height: HEIGHT, role: 'img', 'aria-label': escapeHtml(chartLabel(series, ctx)) }, body);
}

function fact(value, label, className) {
  return `<div class="fact"><div class="num ${className}">${value}</div><div>${label}</div></div>`;
}

function facts(ctx) {
  const { t, names, report } = ctx;
  const leads = momentumFacts(momentum(report.points));
  const myLead = leads.myBestLead > 0 ? fact(`+${leads.myBestLead}`, t.myBestLead(names.me), CLASS_OF.me) : fact('0', t.neverAhead(names.me), CLASS_OF.me);
  const theirLead = leads.theirBestLead > 0 ? fact(`+${leads.theirBestLead}`, t.theirBestLead(names.opponent), CLASS_OF.opponent) : fact('0', t.neverAhead(names.opponent), CLASS_OF.opponent);
  const runs = fact(report.statistics.me.longest_run, t.longestRunOf(names.me), CLASS_OF.me) + fact(report.statistics.opponent.longest_run, t.longestRunOf(names.opponent), CLASS_OF.opponent);
  return myLead + theirLead + runs;
}

export function momentumSection(ctx) {
  const { t, names, report } = ctx;
  if (!report.points.some((point) => point.winner !== null)) {
    return '';
  }
  return `<section class="band" id="momentum"><div class="in"><h2>${t.momentumTitle}</h2><p class="sub">${t.momentumLead({ me: names.me, opponent: names.opponent })}</p><div class="facts">${facts(ctx)}</div><div class="chart" id="chart-momentum" data-tips></div></div></section>`;
}
