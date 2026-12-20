// Mirrored bars, one row for each metric: the owner of the watch on the left, the opponent on the right.
import { betterPlayer, measure, shownMetrics } from '../../report/metrics.js';
import { CLASS_OF } from '../context.js';
import { joined } from '../html.js';
import { partsText, valueText } from './measures.js';

const FULL = 100;
const MIN_VISIBLE = 2;

/** Bar widths in percent: rates share one scale of 0 to 100%, counts are relative to the larger one. */
function barWidth(own, other) {
  if (own.value === null) {
    return 0;
  }
  const largest = own.isRatio ? 1 : Math.max(own.value, other.value ?? 0, 1);
  const width = (own.value / largest) * FULL;
  return own.value > 0 ? Math.max(width, MIN_VISIBLE) : 0;
}

function value(own, ctx, side, isBest) {
  const parts = partsText(own, ctx);
  return `<span class="mv ${side}${isBest ? ' best' : ''}">${valueText(own, ctx)}${parts ? `<small>${parts}</small>` : ''}</span>`;
}

function bar(own, other, side, isBest) {
  return `<div class="mt ${side}"><i class="${isBest ? 'best' : ''}" style="width:${barWidth(own, other).toFixed(1)}%"></i></div>`;
}

function row(metric, ctx) {
  const mine = measure(metric, ctx.report.statistics, 'me');
  const theirs = measure(metric, ctx.report.statistics, 'opponent');
  const better = betterPlayer(metric, mine, theirs);
  const label = ctx.t.metrics[metric.key];
  const aria = ctx.t.compareRowLabel({ label, me: ctx.names.me, mine: valueText(mine, ctx), opponent: ctx.names.opponent, theirs: valueText(theirs, ctx) });
  const bars = value(mine, ctx, 'l', better === 'me') + bar(mine, theirs, 'l', better === 'me') + bar(theirs, mine, 'r', better === 'opponent') + value(theirs, ctx, 'r', better === 'opponent');
  return `<div class="mrow" role="group" aria-label="${aria}"><div class="mlab">${label}</div><div class="mbars" aria-hidden="true">${bars}</div></div>`;
}

function groupBlock(group, metrics, ctx) {
  const rows = joined(metrics.filter((metric) => metric.group === group), (metric) => row(metric, ctx));
  return `<h3 class="grp">${ctx.t.groups[group]}</h3>${rows}`;
}

export function compareSection(ctx) {
  const { t, names, report } = ctx;
  const metrics = shownMetrics(report.setup.isDetailed);
  const groups = [...new Set(metrics.map((metric) => metric.group))];
  const head = `<div class="cmphead" aria-hidden="true"><span class="${CLASS_OF.me}">${names.me}</span><span class="${CLASS_OF.opponent}">${names.opponent}</span></div>`;
  return `<section class="band alt" id="compare"><div class="in"><h2>${t.compareTitle}</h2><p class="sub">${t.compareLead}</p>${head}<div class="cmp">${joined(groups, (group) => groupBlock(group, metrics, ctx))}</div></div></section>`;
}
