// The errors of each player, at the detailed level only: the share of the points lost to an own error when
// serving and when returning, then set by set as balls, one per error, colored by how it ended.
import { ERROR_KINDS, errorsByRole, errorsBySet, hasErrors } from '../../report/errors.js';
import { CLASS_OF } from '../context.js';
import { escapeHtml, joined } from '../html.js';
import { card } from './card.js';
import { ballMeter, partsText, playerColumns, rateText, stat } from './parts.js';

const ROLES = Object.freeze(['serve', 'return']);
const BALL_OF_KIND = Object.freeze({ net: 'net', out: 'out', doubleFault: 'df' });
const MIN_SETS = 2;

/** Only the detailed level tells how points ended, and only a log with errors has any to show. */
function isTold(report) {
  return report.setup.isDetailed && hasErrors(report);
}

function roleColumn(ctx, key) {
  const rates = errorsByRole(ctx.report, key);
  return joined(ROLES, (role) => stat({
    label: ctx.t.roleNames[role], value: rateText(ctx, rates[role]), className: CLASS_OF[key], parts: partsText(rates[role]),
    extra: ballMeter(rates[role].value, 'out', ctx.t.roleNames[role]),
  }));
}

export function errorsRoleSection(ctx) {
  if (!isTold(ctx.report)) {
    return '';
  }
  return card({ id: 'errors-role', title: ctx.t.errorsRoleTitle, hint: ctx.t.errorsRoleHint, body: playerColumns(ctx, (key) => roleColumn(ctx, key)) });
}

function errorBalls(set) {
  return joined(ERROR_KINDS, (kind) => `<i class="${BALL_OF_KIND[kind]}"></i>`.repeat(set[kind]));
}

function setStat(ctx, key, set) {
  const label = ctx.t.errorsSetLabel({ number: set.number, points: set.points });
  const aria = escapeHtml(ctx.t.errorsSetAria({ number: set.number, ...set }));
  const balls = `<span class="pips" role="img" aria-label="${aria}">${errorBalls(set)}</span>`;
  return stat({ label, value: set.total, className: CLASS_OF[key], extra: balls });
}

function keys({ t }) {
  const key = (kind, text) => `<span><b class="ball-key ${BALL_OF_KIND[kind]}"></b>${text}</span>`;
  return `<div class="keys" aria-hidden="true">${key('net', t.endings.errorsNet)}${key('out', t.endings.errorsOut)}${key('doubleFault', t.keyDoubleFault)}</div>`;
}

/** Errors set by set show whether a player tired; one set alone has nothing to compare. */
export function errorsBySetSection(ctx) {
  const sets = (key) => errorsBySet(ctx.report, key);
  if (!isTold(ctx.report) || sets('me').length < MIN_SETS) {
    return '';
  }
  const body = keys(ctx) + playerColumns(ctx, (key) => joined(sets(key), (set) => setStat(ctx, key, set)));
  return card({ id: 'errors-set', title: ctx.t.errorsBySetTitle, body });
}
