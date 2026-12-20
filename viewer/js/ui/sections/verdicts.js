// Strengths and weaknesses of each player, one card each.
import { verdicts } from '../../report/metrics.js';
import { CLASS_OF, PLAYER_KEYS, otherKey } from '../context.js';
import { joined } from '../html.js';
import { partsText, valueText } from './measures.js';

const TEXTS_OF_TONE = Object.freeze({ good: 'strengths', bad: 'weaknesses' });
const MARK_OF_TONE = Object.freeze({ good: ['g', '+'], bad: ['b', '!'], even: ['g', '+'] });

function itemParameters(item, ctx, key) {
  const measured = item.mine
    ? { mine: valueText(item.mine, ctx), theirs: valueText(item.theirs, ctx), mineParts: partsText(item.mine, ctx) }
    : {};
  return { ...item, ...measured, other: ctx.names[otherKey(key)] };
}

function itemText(item, ctx, key) {
  const parameters = itemParameters(item, ctx, key);
  if (item.tone === 'even') {
    return ctx.t.even({ ...parameters, label: ctx.t.metrics[item.key] });
  }
  return ctx.t[TEXTS_OF_TONE[item.tone]][item.key](parameters);
}

function itemList(items, ctx, key) {
  if (items.length === 0) {
    return `<li><i></i><span class="small">${ctx.t.nothingStood}</span></li>`;
  }
  return joined(items, (item) => {
    const [className, mark] = MARK_OF_TONE[item.tone];
    return `<li class="${className}"><i aria-hidden="true">${mark}</i><span>${itemText(item, ctx, key)}</span></li>`;
  });
}

function card(ctx, key) {
  const { t, names, report } = ctx;
  const found = verdicts(report.statistics, key, report.setup.isDetailed);
  const points = `<span class="small"><span class="num total">${report.statistics[key].points_won}</span> ${t.pointsSuffix}</span>`;
  return `<article class="pcard"><header><h3 class="pname ${CLASS_OF[key]}">${names[key]}</h3>${points}</header><h4>${t.strengthsTitle}</h4><ul>${itemList(found.strengths, ctx, key)}</ul><h4>${t.weaknessesTitle}</h4><ul>${itemList(found.weaknesses, ctx, key)}</ul></article>`;
}

export function verdictSection(ctx) {
  const { t } = ctx;
  return `<section class="band" id="verdicts"><div class="in"><h2>${t.verdictTitle}</h2><p class="sub">${t.verdictLead}</p><div class="sw2">${joined(PLAYER_KEYS, (key) => card(ctx, key))}</div></div></section>`;
}
