// The pieces the statistic cards are built from: rows of balls, the dark scoreboards of the pressure cards, one
// column per player and a labeled big number. Every card draws with them, so they all read the same way.
import { CLASS_OF, PLAYER_KEYS } from '../context.js';
import { escapeHtml, joined } from '../html.js';

const BALLS_IN_METER = 10;

/** One ball for each of `whole`, the first `part` of them filled with the class given. */
export function ballRow(part, whole, filledClass) {
  return joined(Array.from({ length: whole }, (_, index) => index < part), (isFilled) => `<i class="${isFilled ? filledClass : ''}"></i>`);
}

/** A rate as ten balls, the filled ones in the class given. */
export function ballMeter(value, filledClass, label) {
  const filled = Math.round((value ?? 0) * BALLS_IN_METER);
  return `<span class="pips" role="img" aria-label="${escapeHtml(label)}">${ballRow(filled, BALLS_IN_METER, filledClass)}</span>`;
}

/** One line of a scoreboard: a label, the part out of the whole and a ball for each chance. */
export function boardLine(ctx, { label, part, whole, filledClass }) {
  const aria = escapeHtml(ctx.t.pressureLabel({ label, part, whole }));
  const empty = whole === 0 ? `<span class="none">${ctx.t.noChance}</span>` : '';
  const balls = `<span class="pips">${ballRow(part, whole, filledClass)}${empty}</span>`;
  return `<div class="pline" role="img" aria-label="${aria}"><span class="lab">${label}</span><b class="num">${part}<small>/${whole}</small></b>${balls}</div>`;
}

/** A dark scoreboard for each player, its lines written by linesOf(key). */
export function scoreboards(ctx, linesOf) {
  const board = (key) => `<div class="scoreboard"><h3 class="pname ${CLASS_OF[key]}">${ctx.names[key]}</h3>${linesOf(key)}</div>`;
  return `<div class="duo">${joined(PLAYER_KEYS, board)}</div>`;
}

/** A column for each player under the name, its content written by contentOf(key). */
export function playerColumns(ctx, contentOf) {
  const column = (key) => `<div class="col"><h3 class="pname ${CLASS_OF[key]}">${ctx.names[key]}</h3>${contentOf(key)}</div>`;
  return `<div class="duo">${joined(PLAYER_KEYS, column)}</div>`;
}

/** A small label over a big number; parts and extra go after the number. */
export function stat({ label, value, className = '', parts = '', extra = '' }) {
  return `<div class="stat full"><span class="lab">${label}</span><b class="num ${className}">${value}${parts}</b>${extra}</div>`;
}

/** A rate as a percent with its parts, or the word for none when nothing was counted. */
export function rateText(ctx, rate) {
  return rate.value === null ? ctx.t.noneYet : ctx.format.percent(rate.value);
}

export function partsText(rate) {
  return rate.of === 0 ? '' : `<small>${rate.count}/${rate.of}</small>`;
}

/** A big number with a short label under it. */
export function fact(value, label, className = '') {
  return `<div class="fact"><b class="num ${className}">${value}</b><span>${label}</span></div>`;
}
