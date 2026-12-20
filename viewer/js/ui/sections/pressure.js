// Break points as two small scoreboards: for each player the chances converted and the break points saved, each
// chance a ball, filled when it went the way of the player.
import { CLASS_OF, PLAYER_KEYS } from '../context.js';
import { escapeHtml, joined } from '../html.js';
import { card } from './card.js';

const LINES = Object.freeze([
  { key: 'converted', part: 'break_points_won', whole: 'break_point_chances' },
  { key: 'saved', part: 'break_points_saved', whole: 'break_points_faced' },
]);

function balls(part, whole, key) {
  return joined(Array.from({ length: whole }, (_, index) => index < part), (isFilled) => `<i class="${isFilled ? CLASS_OF[key] : ''}"></i>`);
}

function line(ctx, key, { key: lineKey, part, whole }) {
  const own = ctx.report.statistics[key];
  const label = ctx.t.pressure[lineKey];
  const aria = escapeHtml(ctx.t.pressureLabel({ label, part: own[part], whole: own[whole] }));
  const empty = own[whole] === 0 ? `<span class="none">${ctx.t.noChance}</span>` : '';
  return `<div class="pline" role="img" aria-label="${aria}"><span class="lab">${label}</span><b class="num">${own[part]}<small>/${own[whole]}</small></b><span class="pips">${balls(own[part], own[whole], key)}${empty}</span></div>`;
}

function scoreboard(ctx, key) {
  return `<div class="scoreboard"><h3 class="pname ${CLASS_OF[key]}">${ctx.names[key]}</h3>${joined(LINES, (item) => line(ctx, key, item))}</div>`;
}

export function pressureSection(ctx) {
  return card({ id: 'pressure', title: ctx.t.pressureTitle, body: `<div class="duo">${joined(PLAYER_KEYS, (key) => scoreboard(ctx, key))}</div>` });
}
