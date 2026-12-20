// How the watch owner moved, from the watch only: where the owner stood while serving and while returning, and
// the steps and meters of each set with the steps of an average game.
import { setMotion, zonesByRole } from '../../report/movement.js';
import { CLASS_OF } from '../context.js';
import { joined } from '../html.js';
import { halfCourt } from '../drawings/half_court.js';
import { card, watchBadge } from './card.js';
import { fact } from './parts.js';

const ROLES = Object.freeze(['serve', 'return']);
const OTHER_HALF = 'otherHalf';

function roleColumn(ctx, role, shares) {
  const { t, format } = ctx;
  const own = shares.filter((item) => item.zone !== OTHER_HALF);
  const percents = Object.fromEntries(shares.map((item) => [item.zone, format.percent(item.share)]));
  const picture = halfCourt(own, ctx, t.rolesLabel({ role: t.roleNames[role], ...percents }));
  return `<div class="col"><h3 class="pname ${CLASS_OF.me}">${t.roleNames[role]}</h3>${picture}<p class="small">${t.otherHalfShare(percents[OTHER_HALF])}</p></div>`;
}

export function rolesSection(ctx) {
  const zones = zonesByRole(ctx.report);
  if (zones === null) {
    return '';
  }
  const body = `<div class="duo">${joined(ROLES, (role) => roleColumn(ctx, role, zones[role]))}</div>`;
  return card({ id: 'roles', title: ctx.t.rolesTitle, hint: ctx.t.rolesHint, badge: watchBadge(ctx), body });
}


function setRow(ctx, set) {
  const { t, format } = ctx;
  const facts = fact(format.number(set.steps), t.movementSteps) + fact(format.number(set.distanceM), t.movementMeters) + fact(format.number(set.stepsPerGame), t.movementPerGame);
  return `<div class="setrow"><div class="lab">${t.setMark(set.number)}</div><div class="facts">${facts}</div></div>`;
}

export function movementSection(ctx) {
  const sets = setMotion(ctx.report);
  if (sets === null) {
    return '';
  }
  return card({ id: 'movement', title: ctx.t.movementTitle, badge: watchBadge(ctx), body: `<div class="games">${joined(sets, (set) => setRow(ctx, set))}</div>` });
}
