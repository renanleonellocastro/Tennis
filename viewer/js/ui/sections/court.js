// Where the watch owner stood: the court seen from above, the density of positions over it, and the share of time
// in each zone. Positions are already relative to the court; GPS coordinates never reach the page.
import {
  HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_SINGLES_WIDTH, SERVICE_LINE, VIEW_HALF_LENGTH, VIEW_HALF_WIDTH,
  densityCells, foldedTrack, zoneShares,
} from '../../report/court.js';
import { escapeHtml, joined } from '../html.js';
import { element, round } from '../svg.js';

export const COURT_MODES = Object.freeze({ folded: 'folded', raw: 'raw' });
const MAX_WIDTH = 420;
const LINE_METERS = 0.05;
const NET_POST_METERS = 0.9;
const CENTER_MARK_METERS = 0.3;
const BLUR_METERS = 0.35;
const LABEL_OFFSETS = Object.freeze({ near: -HALF_COURT_LENGTH - 3.2, far: HALF_COURT_LENGTH + 2.4 });
const ZONE_SPANS = Object.freeze({
  behindBaseline: [-VIEW_HALF_LENGTH, -HALF_COURT_LENGTH],
  backCourt: [-HALF_COURT_LENGTH, -SERVICE_LINE],
  nearNet: [-SERVICE_LINE, 0],
  otherHalf: [0, VIEW_HALF_LENGTH],
});
const COURT_LINES = Object.freeze([
  [-HALF_DOUBLES_WIDTH, -HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, -HALF_COURT_LENGTH],
  [-HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH],
  [-HALF_DOUBLES_WIDTH, -HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH],
  [HALF_DOUBLES_WIDTH, -HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH],
  [-HALF_SINGLES_WIDTH, -HALF_COURT_LENGTH, -HALF_SINGLES_WIDTH, HALF_COURT_LENGTH],
  [HALF_SINGLES_WIDTH, -HALF_COURT_LENGTH, HALF_SINGLES_WIDTH, HALF_COURT_LENGTH],
  [-HALF_SINGLES_WIDTH, -SERVICE_LINE, HALF_SINGLES_WIDTH, -SERVICE_LINE],
  [-HALF_SINGLES_WIDTH, SERVICE_LINE, HALF_SINGLES_WIDTH, SERVICE_LINE],
  [0, -SERVICE_LINE, 0, SERVICE_LINE],
  [0, -HALF_COURT_LENGTH, 0, -HALF_COURT_LENGTH + CENTER_MARK_METERS],
  [0, HALF_COURT_LENGTH, 0, HALF_COURT_LENGTH - CENTER_MARK_METERS],
]);

/** Meters to pixels: across grows to the right, along grows upward, so the own half is at the bottom. */
function projection(width) {
  const scale = width / (2 * VIEW_HALF_WIDTH);
  return { scale, x: (across) => round((across + VIEW_HALF_WIDTH) * scale), y: (along) => round((VIEW_HALF_LENGTH - along) * scale), height: round(2 * VIEW_HALF_LENGTH * scale) };
}

function positionsFor(ctx) {
  const { report, courtMode } = ctx;
  return courtMode === COURT_MODES.folded && report.kind === 'match' ? foldedTrack(report.track, report.games) : report.track;
}

function density(view, positions) {
  const cells = densityCells(positions);
  const blur = element('filter', { id: 'heat-blur', x: '-20%', y: '-20%', width: '140%', height: '140%' }, element('feGaussianBlur', { stdDeviation: round(BLUR_METERS * view.scale * 2) }));
  const rects = joined(cells, (cell) => element('rect', {
    class: `heat-${cell.level}`, x: view.x(cell.across), y: view.y(cell.along + cell.height), width: round(cell.width * view.scale) + 0.5, height: round(cell.height * view.scale) + 0.5,
  }));
  return `<defs>${blur}</defs><g filter="url(#heat-blur)">${rects}</g>`;
}

function lines(view) {
  const width = Math.max(1.5, LINE_METERS * view.scale);
  const court = joined(COURT_LINES, ([x1, y1, x2, y2]) => element('line', { x1: view.x(x1), y1: view.y(y1), x2: view.x(x2), y2: view.y(y2), 'stroke-width': round(width) }));
  const reach = HALF_DOUBLES_WIDTH + NET_POST_METERS;
  const net = element('line', { class: 'net', x1: view.x(-reach), x2: view.x(reach), y1: view.y(0), y2: view.y(0), 'stroke-width': round(width * 2.2) });
  const posts = joined([-reach, reach], (across) => element('circle', { class: 'post', cx: view.x(across), cy: view.y(0), r: round(width * 1.8) }));
  return `<g class="lines">${court}</g>${net}${posts}`;
}

function endLabels(view, ctx) {
  const { t, names, courtMode, report } = ctx;
  const isFolded = courtMode === COURT_MODES.folded && report.kind === 'match';
  const [near, far] = isFolded ? [t.sideOf(names.me), t.sideOf(names.opponent)] : [t.oneEnd, t.otherEnd];
  const size = Math.max(13, round(view.scale * 0.7));
  const label = (text, along) => element('text', { class: 'end', x: round(view.x(0)), y: view.y(along), 'text-anchor': 'middle', 'font-size': size }, text);
  return label(near, LABEL_OFFSETS.near) + label(far, LABEL_OFFSETS.far);
}

function zoneAreas(view, ctx, shares) {
  if (ctx.courtMode !== COURT_MODES.folded || ctx.report.kind !== 'match') {
    return element('rect', { class: 'hit', x: 0, y: 0, width: view.x(VIEW_HALF_WIDTH), height: view.height, 'data-tip': escapeHtml(ctx.t.courtRawTip) });
  }
  return joined(shares, ({ zone, share }) => {
    const [from, to] = ZONE_SPANS[zone];
    const tip = ctx.t.zoneTip({ zone: ctx.t.zones[zone], share: ctx.format.percent(share) });
    return element('rect', { class: 'hit', x: 0, y: view.y(to), width: view.x(VIEW_HALF_WIDTH), height: round(view.y(from) - view.y(to)), 'data-tip': escapeHtml(tip) });
  });
}

export function courtChart(ctx, containerWidth) {
  const view = projection(Math.min(containerWidth, MAX_WIDTH));
  const positions = positionsFor(ctx);
  const width = view.x(VIEW_HALF_WIDTH);
  const court = element('rect', { class: 'runoff', width, height: view.height }) + element('rect', {
    class: 'surface', x: view.x(-HALF_DOUBLES_WIDTH), y: view.y(HALF_COURT_LENGTH), width: round(2 * HALF_DOUBLES_WIDTH * view.scale), height: round(2 * HALF_COURT_LENGTH * view.scale),
  });
  const body = court + density(view, positions) + lines(view) + endLabels(view, ctx) + zoneAreas(view, ctx, zoneShares(positions));
  return element('svg', { viewBox: `0 0 ${width} ${view.height}`, role: 'img', 'aria-label': escapeHtml(ctx.t.courtLabel(ctx.names.me)) }, body);
}

function modeButtons(ctx) {
  const { t, names, courtMode } = ctx;
  const button = (mode, label) => `<button type="button" data-action="court-mode" data-mode="${mode}" aria-pressed="${courtMode === mode}">${label}</button>`;
  return `<div class="seg" role="group" aria-label="${t.courtModeLabel}">${button(COURT_MODES.folded, t.courtFolded(names.me))}${button(COURT_MODES.raw, t.courtRaw)}</div>`;
}

function zoneList(ctx) {
  const { t, format } = ctx;
  const shares = zoneShares(foldedTrack(ctx.report.track, ctx.report.games));
  const rows = joined(shares, ({ zone, share }) =>
    `<div class="zone"><div class="top"><span>${t.zones[zone]}</span><b>${format.percent(share)}</b></div><div class="bar"><i style="width:${(share * 100).toFixed(1)}%"></i></div></div>`);
  return `<h3>${t.zonesTitle}</h3><div class="zones">${rows}</div>`;
}

/** A practice has no games to turn, so it shows the court as recorded, without the zones of a match. */
function sidePanel(ctx) {
  const { t, names, report } = ctx;
  const matchParts = report.kind === 'match' ? modeButtons(ctx) + zoneList(ctx) : '';
  return `<div>${matchParts}<p class="note">${t.courtNote(names.me)}</p></div>`;
}

export function courtSection(ctx) {
  const { t, names, report } = ctx;
  if (report.track.length === 0) {
    return '';
  }
  return `<section class="band" id="court"><div class="in"><h2>${t.courtTitle(names.me)}</h2><p class="sub">${t.courtLead(names.me)}</p><div class="heatwrap"><div class="court chart" id="chart-court" data-tips></div>${sidePanel(ctx)}</div></div></section>`;
}
