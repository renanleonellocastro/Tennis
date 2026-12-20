// A court seen from above and lying across the card: one end on the left, the other on the right, the net in the
// middle. The pictures of the report draw balls and players on it, in meters along and across the court.
import { HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_SINGLES_WIDTH, SERVICE_LINE } from '../../report/court.js';
import { escapeHtml, joined } from '../html.js';
import { element, round } from '../svg.js';

const SCALE = 11;
const MARGIN = Object.freeze({ along: 4.2, across: 1.7 });
const BALL_RADIUS = 5.4;
const PLAYER_RADIUS = 12;
const NET_REACH = HALF_DOUBLES_WIDTH + 0.9;
// The plastic sequence spreads points evenly over a box, the same way every time.
const SEQUENCE = Object.freeze([0.7548776662466927, 0.5698402909980532]);
const VIEW = Object.freeze({
  width: round(2 * (HALF_COURT_LENGTH + MARGIN.along) * SCALE),
  height: round(2 * (HALF_DOUBLES_WIDTH + MARGIN.across) * SCALE),
});
const LINES = Object.freeze([
  [-HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH],
  [-HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH],
  [-HALF_COURT_LENGTH, -HALF_SINGLES_WIDTH, HALF_COURT_LENGTH, -HALF_SINGLES_WIDTH],
  [-HALF_COURT_LENGTH, HALF_SINGLES_WIDTH, HALF_COURT_LENGTH, HALF_SINGLES_WIDTH],
  [-HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, -HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH],
  [HALF_COURT_LENGTH, -HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH],
  [-SERVICE_LINE, -HALF_SINGLES_WIDTH, -SERVICE_LINE, HALF_SINGLES_WIDTH],
  [SERVICE_LINE, -HALF_SINGLES_WIDTH, SERVICE_LINE, HALF_SINGLES_WIDTH],
  [-SERVICE_LINE, 0, SERVICE_LINE, 0],
]);

/** Meters along (left to right) to pixels. */
function sketchX(along) {
  return round((along + HALF_COURT_LENGTH + MARGIN.along) * SCALE);
}

/** Meters across (top to bottom) to pixels. */
function sketchY(across) {
  return round((across + HALF_DOUBLES_WIDTH + MARGIN.across) * SCALE);
}

function lines() {
  const court = joined(LINES, ([x1, y1, x2, y2]) => element('line', { x1: sketchX(x1), y1: sketchY(y1), x2: sketchX(x2), y2: sketchY(y2) }));
  const net = element('line', { class: 'net', x1: sketchX(0), x2: sketchX(0), y1: sketchY(-NET_REACH), y2: sketchY(NET_REACH) });
  return `<g class="lines">${court}</g>${net}`;
}

function surface() {
  const court = { x: sketchX(-HALF_COURT_LENGTH), y: sketchY(-HALF_DOUBLES_WIDTH), width: round(2 * HALF_COURT_LENGTH * SCALE), height: round(2 * HALF_DOUBLES_WIDTH * SCALE) };
  return element('rect', { class: 'runoff', width: VIEW.width, height: VIEW.height, rx: 10 }) + element('rect', { class: 'surface', ...court });
}

/** The whole picture: the court, then what lies on it. The label tells the same as the picture, for screen readers. */
export function courtSketch(content, label) {
  const attributes = { class: 'sketch', viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, role: 'img', 'aria-label': escapeHtml(label) };
  return element('svg', attributes, surface() + lines() + content);
}

/** A tennis ball with its seam; the class gives its color. */
export function ball([along, across], className) {
  const [x, y] = [sketchX(along), sketchY(across)];
  const seam = `M${round(x - BALL_RADIUS * 0.7)},${round(y - BALL_RADIUS * 0.7)}Q${round(x + BALL_RADIUS * 0.3)},${y} ${round(x - BALL_RADIUS * 0.7)},${round(y + BALL_RADIUS * 0.7)}`;
  return `<g class="ball ${className}">${element('circle', { cx: x, cy: y, r: BALL_RADIUS })}${element('path', { d: seam })}</g>`;
}

/** A player as a round token with the first letter of the name, in the color of the player. */
export function playerToken([along, across], className, initial) {
  const [x, y] = [sketchX(along), sketchY(across)];
  const token = element('circle', { cx: x, cy: y, r: PLAYER_RADIUS });
  return `<g class="token ${className}">${token}${element('text', { x, y: round(y + 4.5), 'text-anchor': 'middle' }, escapeHtml(initial))}</g>`;
}

function fraction(value) {
  return value - Math.floor(value);
}

/** Count places spread evenly inside a box of meters, given as [[alongFrom, alongTo], [acrossFrom, acrossTo]]. */
export function spread(count, [[alongFrom, alongTo], [acrossFrom, acrossTo]]) {
  return Array.from({ length: count }, (_, index) => [
    alongFrom + fraction(0.5 + (index + 1) * SEQUENCE[0]) * (alongTo - alongFrom),
    acrossFrom + fraction(0.5 + (index + 1) * SEQUENCE[1]) * (acrossTo - acrossFrom),
  ]);
}

/** Count places in rows along a line across the court, filled from the line outward by the step. */
export function stacked(count, { along, step, across: [from, to] }) {
  const perColumn = Math.max(1, Math.floor((to - from) / Math.abs(step)));
  return Array.from({ length: count }, (_, index) => [along + Math.floor(index / perColumn) * step, from + (index % perColumn + 0.5) * Math.abs(step)]);
}
