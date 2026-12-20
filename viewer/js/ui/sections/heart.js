// Heart rate of the watch owner over the activity: the line of every sample, the match average and, for a match,
// one dot for each point in the color of its winner, over bands that mark the sets.
import { heartFacts, setWindows } from '../../report/heart.js';
import { CLASS_OF } from '../context.js';
import { minutesAndSeconds } from '../format.js';
import { escapeHtml, joined } from '../html.js';
import { element, linePath, linearScale, niceTicks, round } from '../svg.js';

const HEIGHT = 250;
const MARGIN = Object.freeze({ top: 14, right: 12, bottom: 30, left: 38 });
const PIXELS_PER_X_TICK = 90;
const Y_TICKS = 5;
const PADDING_BPM = 5;
const SECONDS_PER_MINUTE = 60;
const DOT_RADIUS = 3.6;

function frame(heart, width) {
  const rates = heart.map((sample) => sample.rate);
  const lastMinute = Math.max(1, heart.at(-1).time / SECONDS_PER_MINUTE);
  const y = niceTicks(Math.min(...rates) - PADDING_BPM, Math.max(...rates) + PADDING_BPM, Y_TICKS);
  const x = niceTicks(0, lastMinute, Math.max(2, Math.floor(width / PIXELS_PER_X_TICK)));
  return {
    width,
    x: linearScale([0, lastMinute * SECONDS_PER_MINUTE], [MARGIN.left, width - MARGIN.right]),
    y: linearScale(y.domain, [HEIGHT - MARGIN.bottom, MARGIN.top]),
    xTicks: x.ticks.filter((minute) => minute <= lastMinute),
    yTicks: y.ticks,
  };
}

function axes(chart, t) {
  const bottom = HEIGHT - MARGIN.bottom;
  const xLabels = joined(chart.xTicks, (minute) => element('text', { x: round(chart.x(minute * SECONDS_PER_MINUTE)), y: bottom + 18, 'text-anchor': 'middle' }, t.minuteAxis(minute)));
  const yLabels = joined(chart.yTicks, (rate) => element('text', { x: MARGIN.left - 6, y: round(chart.y(rate)) + 4, 'text-anchor': 'end' }, rate));
  return `<g class="axis">${xLabels}${yLabels}</g>`;
}

/** Every other set gets a light band, so the sets read apart without a legend. */
function setBands(chart, report, t) {
  const windows = setWindows(report.sets, report.points);
  if (windows.length < 2) {
    return '';
  }
  const left = (window) => Math.max(MARGIN.left, chart.x(Math.max(0, window.from)));
  const right = (window) => Math.min(chart.width - MARGIN.right, chart.x(window.to));
  return joined(windows, (window, index) => (index % 2 === 1
    ? element('rect', { class: 'band-set', x: round(left(window)), y: MARGIN.top, width: round(right(window) - left(window)), height: HEIGHT - MARGIN.top - MARGIN.bottom })
    : '') + element('text', { class: 'mark', x: round(left(window)) + 6, y: MARGIN.top + 12 }, t.setMark(window.number)));
}

function averageLine(chart, average, t) {
  const y = round(chart.y(average));
  return element('line', { class: 'avg', x1: MARGIN.left, x2: chart.width - MARGIN.right, y1: y, y2: y })
    + element('text', { class: 'mark', x: chart.width - MARGIN.right, y: y - 5, 'text-anchor': 'end' }, t.heartAverageMark(average));
}

function pointTip(point, { t, names }) {
  const ending = point.isDoubleFault ? t.endingWords.double_fault : t.endingWords[point.ending] ?? '';
  return t.heartDetails({ ...minutesAndSeconds(point.time), set: point.set, game: point.game, rate: point.heartRate, outcome: t.pointWonBy({ winner: names[point.winner], ending }) });
}

function dots(chart, ctx) {
  const points = (ctx.report.points ?? []).filter((point) => point.winner !== null && point.heartRate !== null);
  return joined(points, (point) => element('circle', {
    class: `dot ${CLASS_OF[point.winner]}`, r: DOT_RADIUS, cx: round(chart.x(point.time)), cy: round(chart.y(point.heartRate)), 'data-tip': escapeHtml(pointTip(point, ctx)),
  }));
}

export function heartChart(ctx, width) {
  const { report, t, names } = ctx;
  const chart = frame(report.heart, width);
  const line = element('path', { class: 'hr-line', d: linePath(report.heart.map((sample) => [chart.x(sample.time), chart.y(sample.rate)])) });
  const bands = report.kind === 'match' ? setBands(chart, report, t) : '';
  const body = bands + averageLine(chart, report.activity.heartRate.average, t) + line + axes(chart, t) + dots(chart, ctx);
  const label = t.heartLabel({ name: names.me, average: report.activity.heartRate.average, max: report.activity.heartRate.max });
  return element('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, height: HEIGHT, role: 'img', 'aria-label': escapeHtml(label) }, body);
}

function fact(value, label) {
  return value === null ? '' : `<div class="fact"><div class="num">${value}</div><div>${label}</div></div>`;
}

function facts(ctx) {
  const { report, t, names } = ctx;
  const heart = report.activity.heartRate;
  const base = fact(heart.average, t.heartAverage) + fact(heart.max, t.heartMax);
  if (report.kind !== 'match') {
    return base;
  }
  const found = heartFacts(report);
  const points = fact(found.onMyPoints, t.heartOnPoints(names.me)) + fact(found.onTheirPoints, t.heartOnPoints(names.opponent));
  return base + points + joined(found.bySet, (set) => fact(set.average, t.heartInSet(set.number)));
}

export function heartSection(ctx) {
  const { report, t, names } = ctx;
  if (report.heart.length < 2 || report.activity.heartRate === null) {
    return '';
  }
  return `<section class="band alt" id="heart"><div class="in"><h2>${t.heartTitle(names.me)}</h2><p class="sub">${report.kind === 'match' ? t.heartLead(names.me) : t.heartLeadPractice(names.me)}</p><div class="facts">${facts(ctx)}</div><div class="chart" id="chart-heart" data-tips></div></div></section>`;
}
