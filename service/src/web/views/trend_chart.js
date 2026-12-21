// A small line chart of one share (0 to 100 percent) over the saved matches, drawn on the server as SVG: no script
// needed. A trend always has two points or more (trendOf).
import { escapeHtml } from './html.js';
import { formatDate, formatMetric } from './format.js';

const WIDTH = 320;
const HEIGHT = 120;
const PAD = Object.freeze({ left: 30, right: 10, top: 10, bottom: 22 });
const PERCENT_TOP = 100;

function scaleOf(points) {
  const spanX = WIDTH - PAD.left - PAD.right;
  const spanY = HEIGHT - PAD.top - PAD.bottom;
  const x = (index) => PAD.left + (index * spanX) / (points.length - 1);
  return { top: PERCENT_TOP, x, y: (value) => PAD.top + spanY - (value * spanY) / PERCENT_TOP };
}

function axis(view, metric, scale, points) {
  const line = (value) => `<line class="grid" x1="${PAD.left}" x2="${WIDTH - PAD.right}" y1="${scale.y(value)}" y2="${scale.y(value)}"/>`;
  const label = (value) => `<text x="${PAD.left - 4}" y="${scale.y(value) + 4}" text-anchor="end">${formatMetric(view, metric, value)}</text>`;
  const first = `<text x="${PAD.left}" y="${HEIGHT - 4}">${formatDate(view, points[0].playedAt)}</text>`;
  const last = `<text x="${WIDTH - PAD.right}" y="${HEIGHT - 4}" text-anchor="end">${formatDate(view, points.at(-1).playedAt)}</text>`;
  return `<g class="axis">${line(0)}${line(scale.top)}${label(0)}${label(scale.top)}${first}${last}</g>`;
}

function dots(view, metric, scale, points) {
  return points.map((point, index) => {
    const tip = escapeHtml(`${formatDate(view, point.playedAt)}: ${formatMetric(view, metric, point.value)}`);
    return `<circle class="dot me" r="4" cx="${scale.x(index)}" cy="${scale.y(point.value)}" data-tip="${tip}" tabindex="0"><title>${tip}</title></circle>`;
  }).join('');
}

/** The card of one trend; `points` are { playedAt, value }, oldest first. */
export function trendChart(view, metric, points) {
  const scale = scaleOf(points);
  const path = points.map((point, index) => `${scale.x(index)},${scale.y(point.value)}`).join(' ');
  const summary = view.t.history.trendSummary(formatMetric(view, metric, points[0].value), formatMetric(view, metric, points.at(-1).value));
  const svg = `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${escapeHtml(`${view.t.metrics[metric.key]}: ${summary}`)}">
${axis(view, metric, scale, points)}<polyline class="trend-line" points="${path}"/>${dots(view, metric, scale, points)}</svg>`;
  return `<div class="trend"><h3>${view.t.metrics[metric.key]}</h3><p class="small">${summary}</p><div class="chart">${svg}</div></div>`;
}
