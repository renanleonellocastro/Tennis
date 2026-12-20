// Points won, the clearest measure of who played better: on a court, each point a player won is a ball on the
// other end, in the service boxes when the player served and deep when the player returned. Under it, the share
// of all points and of the points on serve and on return.
import { HALF_COURT_LENGTH, HALF_SINGLES_WIDTH, SERVICE_LINE } from '../../report/court.js';
import { pointsByRole } from '../../report/serve_return.js';
import { hasPlayedPoint } from '../../report/tally.js';
import { CLASS_OF, PLAYER_KEYS } from '../context.js';
import { joined } from '../html.js';
import { ball, courtSketch, playerToken, spread } from '../drawings/sketch.js';
import { card } from './card.js';
import { ballMeter, partsText, playerColumns, rateText, stat } from './parts.js';
import { initialOf } from './serve.js';

const SIDE = Object.freeze({ me: -1, opponent: 1 });
const EDGE = 0.5;
const TOKEN_ALONG = HALF_COURT_LENGTH + 1.9;
const ACROSS = Object.freeze([-HALF_SINGLES_WIDTH + EDGE, HALF_SINGLES_WIDTH - EDGE]);
const ROLES = Object.freeze(['serve', 'return']);

/** Along the other end of the player: the service boxes for points on serve, the back court for points on return. */
function landing(key, [from, to]) {
  const far = -SIDE[key];
  return [[Math.min(from * far, to * far), Math.max(from * far, to * far)], ACROSS];
}

const AREAS = Object.freeze({ serve: [EDGE, SERVICE_LINE - EDGE], return: [SERVICE_LINE + EDGE, HALF_COURT_LENGTH - EDGE] });

function playerBalls(ctx, key, roles) {
  const balls = joined(ROLES, (role) => joined(spread(roles[role].count, landing(key, AREAS[role])), (place) => ball(place, `${CLASS_OF[key]} ${role}`)));
  return balls + playerToken([TOKEN_ALONG * SIDE[key], 0], CLASS_OF[key], initialOf(ctx.raw[key]));
}

function courtPicture(ctx, roles) {
  const { t, names } = ctx;
  const { me, opponent } = roles;
  const label = t.pointsCourtLabel({
    me: names.me, myServe: me.serve.count, myReturn: me.return.count,
    opponent: names.opponent, theirServe: opponent.serve.count, theirReturn: opponent.return.count,
  });
  return courtSketch(joined(PLAYER_KEYS, (key) => playerBalls(ctx, key, roles[key])), label);
}

function column(ctx, key, roles) {
  const own = roles[key];
  const total = stat({ label: ctx.t.pointsShare, value: rateText(ctx, own.total), className: CLASS_OF[key], parts: partsText(own.total) });
  const byRole = joined(ROLES, (role) => {
    const meter = ballMeter(own[role].value, CLASS_OF[key], ctx.t.pointsRoles[role]);
    return stat({ label: ctx.t.pointsRoles[role], value: rateText(ctx, own[role]), className: CLASS_OF[key], parts: partsText(own[role]), extra: meter });
  });
  return total + byRole;
}

function keys({ t }) {
  return `<div class="keys" aria-hidden="true"><span><b class="ball-key won-serve"></b>${t.keyServeWon}</span><span><b class="ball-key won-return"></b>${t.keyReturnWon}</span></div>`;
}

export function pointsSection(ctx) {
  if (!hasPlayedPoint(ctx.report)) {
    return '';
  }
  const roles = Object.fromEntries(PLAYER_KEYS.map((key) => [key, pointsByRole(ctx.report, key)]));
  const body = courtPicture(ctx, roles) + keys(ctx) + playerColumns(ctx, (key) => column(ctx, key, roles));
  return card({ id: 'points', title: ctx.t.pointsTitle, body });
}
