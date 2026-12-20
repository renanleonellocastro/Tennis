// What went well and what to improve for one player: a few short chips picked from the strengths and weaknesses.
import { verdicts } from '../../report/metrics.js';
import { joined } from '../html.js';

const MAX_CHIPS = 3;
const MAX_TO_IMPROVE = 2;
const MARKS = Object.freeze({ good: '+', bad: '!', even: '=' });

/** The numbers a chip text may use: the value, the parts as 1/7, and the counts of the balance items. */
function chipParameters(item, { format }) {
  const { mine } = item;
  if (mine === undefined) {
    return { ...item, parts: `${item.count}/${item.games}` };
  }
  const value = mine.isRatio ? format.percent(mine.value) : format.number(mine.value);
  return { value, parts: `${mine.count}/${mine.of}` };
}

function chip(item, ctx) {
  const text = ctx.t.chips[item.key](chipParameters(item, ctx));
  return `<li class="chip ${item.tone}"><i aria-hidden="true">${MARKS[item.tone]}</i>${text}</li>`;
}

/** Three chips at most: up to two to improve, the rest what went well, the clearest first. */
function picked({ strengths, weaknesses }) {
  const toImprove = weaknesses.slice(0, MAX_TO_IMPROVE);
  return [...strengths.slice(0, MAX_CHIPS - toImprove.length), ...toImprove];
}

export function chipList(ctx, key) {
  const { report } = ctx;
  const items = picked(verdicts(report.statistics, key, report.setup.isDetailed));
  const label = ctx.t.chipsLabel(ctx.names[key]);
  return items.length === 0 ? '' : `<ul class="chips" aria-label="${label}">${joined(items, (item) => chip(item, ctx))}</ul>`;
}
