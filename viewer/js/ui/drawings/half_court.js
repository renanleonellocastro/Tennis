// Half a court seen from above and standing up: the net at the top, the baseline near the bottom and the run back
// behind it. The zones of the position card are shaded by the share of time spent in each, the busiest brightest.
import { HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_SINGLES_WIDTH, SERVICE_LINE } from '../../report/court.js';
import { escapeHtml, joined } from '../html.js';
import { element, round } from '../svg.js';

const SCALE = 12;
const RUN_BACK = 3.4;
const MARGIN = 0.8;
const NET_REACH = HALF_DOUBLES_WIDTH + 0.5;
const MIN_SHADE = 0.08;
const SHADE_RANGE = 0.72;
const NAME_DROP = 13;
const VIEW = Object.freeze({
  width: round((2 * HALF_DOUBLES_WIDTH + 2 * MARGIN) * SCALE),
  height: round((HALF_COURT_LENGTH + RUN_BACK + MARGIN) * SCALE),
});
// Each zone as a depth range, in meters from the net.
const BANDS = Object.freeze({
  nearNet: [0, SERVICE_LINE],
  backCourt: [SERVICE_LINE, HALF_COURT_LENGTH],
  behindBaseline: [HALF_COURT_LENGTH, HALF_COURT_LENGTH + RUN_BACK],
});
const LINES = Object.freeze([
  [-HALF_DOUBLES_WIDTH, 0, -HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH],
  [HALF_DOUBLES_WIDTH, 0, HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH],
  [-HALF_SINGLES_WIDTH, 0, -HALF_SINGLES_WIDTH, HALF_COURT_LENGTH],
  [HALF_SINGLES_WIDTH, 0, HALF_SINGLES_WIDTH, HALF_COURT_LENGTH],
  [-HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_COURT_LENGTH],
  [-HALF_SINGLES_WIDTH, SERVICE_LINE, HALF_SINGLES_WIDTH, SERVICE_LINE],
  [0, 0, 0, SERVICE_LINE],
]);

function x(across) {
  return round((across + HALF_DOUBLES_WIDTH + MARGIN) * SCALE);
}

function y(depth) {
  return round((depth + MARGIN) * SCALE);
}

function court() {
  const surface = element('rect', { class: 'surface', x: x(-HALF_DOUBLES_WIDTH), y: y(0), width: round(2 * HALF_DOUBLES_WIDTH * SCALE), height: round(HALF_COURT_LENGTH * SCALE) });
  const lines = joined(LINES, ([x1, y1, x2, y2]) => element('line', { x1: x(x1), y1: y(y1), x2: x(x2), y2: y(y2) }));
  const net = element('line', { class: 'net', x1: x(-NET_REACH), x2: x(NET_REACH), y1: y(0), y2: y(0) });
  return element('rect', { class: 'runoff', width: VIEW.width, height: VIEW.height, rx: 10 }) + surface + `<g class="lines">${lines}</g>${net}`;
}

function band({ zone, share }, busiest, { format, t }) {
  const [from, to] = BANDS[zone];
  const shade = MIN_SHADE + (busiest > 0 ? (share / busiest) * SHADE_RANGE : 0);
  const area = element('rect', { class: 'zone', x: x(-HALF_DOUBLES_WIDTH), y: y(from), width: round(2 * HALF_DOUBLES_WIDTH * SCALE), height: round((to - from) * SCALE), 'fill-opacity': round(shade * 100) / 100 });
  const middle = (y(from) + y(to)) / 2;
  const value = element('text', { class: 'zone-text', x: x(0), y: round(middle), 'text-anchor': 'middle' }, format.percent(share));
  return area + value + element('text', { class: 'zone-name', x: x(0), y: round(middle + NAME_DROP), 'text-anchor': 'middle' }, t.zoneShort[zone]);
}

/** The half court with its three zones; shares are the zoneShares items of those zones, ctx gives format and texts. */
export function halfCourt(shares, ctx, label) {
  const busiest = Math.max(...shares.map((item) => item.share));
  const attributes = { class: 'sketch half', viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, role: 'img', 'aria-label': escapeHtml(label) };
  return element('svg', attributes, court() + joined(shares, (item) => band(item, busiest, ctx)));
}
