// Where the watch owner stood, on the whole court and lying across the card like the other pictures: the density
// of the positions over both ends, then the share of time in each zone of the own half. Positions are already
// relative to the court; GPS coordinates never reach the page.
import {
  HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_SINGLES_WIDTH, SERVICE_LINE, VIEW_HALF_LENGTH, VIEW_HALF_WIDTH,
  densityCells, foldedTrack, zoneShares,
} from '../../report/court.js';
import { escapeHtml, joined } from '../html.js';
import { element, round } from '../svg.js';
import { card, watchBadge } from './card.js';

const MAX_WIDTH = 760;
const LINE_METERS = 0.06;
const NET_POST_METERS = 0.9;
const CENTER_MARK_METERS = 0.3;
const BLUR_METERS = 0.22;
const COURT_LINES = Object.freeze([
  [-HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH],
  [-HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH],
  [-HALF_COURT_LENGTH, -HALF_SINGLES_WIDTH, HALF_COURT_LENGTH, -HALF_SINGLES_WIDTH],
  [-HALF_COURT_LENGTH, HALF_SINGLES_WIDTH, HALF_COURT_LENGTH, HALF_SINGLES_WIDTH],
  [-HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, -HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH],
  [HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH],
  [-SERVICE_LINE, -HALF_SINGLES_WIDTH, -SERVICE_LINE, HALF_SINGLES_WIDTH],
  [SERVICE_LINE, -HALF_SINGLES_WIDTH, SERVICE_LINE, HALF_SINGLES_WIDTH],
  [-SERVICE_LINE, 0, SERVICE_LINE, 0],
  [-HALF_COURT_LENGTH, 0, -HALF_COURT_LENGTH + CENTER_MARK_METERS, 0],
  [HALF_COURT_LENGTH, 0, HALF_COURT_LENGTH - CENTER_MARK_METERS, 0],
]);

/** Meters to pixels: along grows to the right, across grows downward. */
function projection(width) {
  const scale = width / (2 * VIEW_HALF_LENGTH);
  return { scale, x: (along) => round((along + VIEW_HALF_LENGTH) * scale), y: (across) => round((across + VIEW_HALF_WIDTH) * scale), width: round(width), height: round(2 * VIEW_HALF_WIDTH * scale) };
}

function density(view, positions) {
  const blur = element('filter', { id: 'heat-blur', x: '-20%', y: '-20%', width: '140%', height: '140%' }, element('feGaussianBlur', { stdDeviation: round(BLUR_METERS * view.scale * 2) }));
  const rects = joined(densityCells(positions), (cell) => element('rect', {
    class: `heat-${cell.level}`, x: view.x(cell.along), y: view.y(cell.across), width: round(cell.height * view.scale) + 0.5, height: round(cell.width * view.scale) + 0.5,
  }));
  return `<defs>${blur}</defs><g filter="url(#heat-blur)">${rects}</g>`;
}

function lines(view) {
  const width = round(Math.max(1.5, LINE_METERS * view.scale));
  const court = joined(COURT_LINES, ([x1, y1, x2, y2]) => element('line', { x1: view.x(x1), y1: view.y(y1), x2: view.x(x2), y2: view.y(y2), 'stroke-width': width }));
  const reach = HALF_DOUBLES_WIDTH + NET_POST_METERS;
  const net = element('line', { class: 'net', x1: view.x(0), x2: view.x(0), y1: view.y(-reach), y2: view.y(reach), 'stroke-width': round(width * 2.2) });
  return `<g class="lines">${court}</g>${net}`;
}

export function courtChart(ctx, containerWidth) {
  const view = projection(Math.min(containerWidth, MAX_WIDTH));
  const court = element('rect', { class: 'runoff', width: view.width, height: view.height }) + element('rect', {
    class: 'surface', x: view.x(-HALF_COURT_LENGTH), y: view.y(-HALF_DOUBLES_WIDTH), width: round(2 * HALF_COURT_LENGTH * view.scale), height: round(2 * HALF_DOUBLES_WIDTH * view.scale),
  });
  const body = court + density(view, ctx.report.track) + lines(view);
  return element('svg', { viewBox: `0 0 ${view.width} ${view.height}`, role: 'img', 'aria-label': escapeHtml(ctx.t.courtLabel(ctx.names.me)) }, body);
}

/** Games turned to one end only for counting: the zones are the same on both halves. */
function zoneChips(ctx) {
  const { t, format, report } = ctx;
  const folded = report.kind === 'match' ? foldedTrack(report.track, report.games) : report.track;
  const items = joined(zoneShares(folded), ({ zone, share }) => `<li><b class="num">${format.percent(share)}</b><span>${t.zones[zone]}</span></li>`);
  return `<ul class="zones">${items}</ul>`;
}

function scale({ t }) {
  return `<div class="heatkey" aria-hidden="true"><span>${t.heatLess}</span><i></i><span>${t.heatMore}</span></div>`;
}

export function courtSection(ctx) {
  const { t, names, report } = ctx;
  if (report.track.length === 0) {
    return '';
  }
  const body = `<div class="court chart" id="chart-court"></div>${scale(ctx)}${zoneChips(ctx)}`;
  return card({ id: 'court', title: t.courtTitle(names.me), hint: t.courtHint, badge: watchBadge(ctx), body, isWide: true });
}
