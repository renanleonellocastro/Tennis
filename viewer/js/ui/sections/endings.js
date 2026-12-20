// How the points ended, one court for each player hitting from the left: winners in the corners and aces in the
// service boxes of the other end, errors in the net stuck against it, errors out beyond the lines.
import { HALF_COURT_LENGTH, HALF_DOUBLES_WIDTH, HALF_SINGLES_WIDTH, SERVICE_LINE } from '../../report/court.js';
import { CLASS_OF, PLAYER_KEYS } from '../context.js';
import { joined } from '../html.js';
import { ball, courtSketch, playerToken, spread, stacked } from '../drawings/sketch.js';
import { card } from './card.js';
import { initialOf } from './serve.js';

const CORNER = 2.4;
const EDGE = 0.45;
const OUT_REACH = 3.7;
const NET_GAP = -0.55;
const BALL_STEP = -1;
const TOKEN_ALONG = -HALF_COURT_LENGTH - 1.9;
const DEEP = Object.freeze([SERVICE_LINE + 1, HALF_COURT_LENGTH - EDGE]);
const AREAS = Object.freeze({
  winnersTop: [DEEP, [-HALF_SINGLES_WIDTH + EDGE, -HALF_SINGLES_WIDTH + CORNER]],
  winnersBottom: [DEEP, [HALF_SINGLES_WIDTH - CORNER, HALF_SINGLES_WIDTH - EDGE]],
  aces: [[EDGE, SERVICE_LINE - EDGE], [-HALF_SINGLES_WIDTH + EDGE, HALF_SINGLES_WIDTH - EDGE]],
  out: [[HALF_COURT_LENGTH + EDGE + 0.2, HALF_COURT_LENGTH + OUT_REACH], [-HALF_DOUBLES_WIDTH - 1.2, HALF_DOUBLES_WIDTH + 1.2]],
});
// Each kind of ending: the field of the statistics, the color of its balls and where they land.
export const ENDINGS = Object.freeze([
  { key: 'winners', field: 'winners', tone: 'good' },
  { key: 'aces', field: 'aces', tone: 'ace' },
  { key: 'errorsNet', field: 'errors_net', tone: 'net' },
  { key: 'errorsOut', field: 'errors_out', tone: 'out' },
]);

/** Winners go to both deep corners in turn, so neither corner fills up first. */
function winnerPlaces(count) {
  const top = spread(Math.ceil(count / 2), AREAS.winnersTop);
  const bottom = spread(Math.floor(count / 2), AREAS.winnersBottom);
  return [...top, ...bottom];
}

const PLACES = Object.freeze({
  winners: winnerPlaces,
  aces: (count) => spread(count, AREAS.aces),
  errorsNet: (count) => stacked(count, { along: NET_GAP, step: BALL_STEP, across: [-HALF_SINGLES_WIDTH, HALF_SINGLES_WIDTH] }),
  errorsOut: (count) => spread(count, AREAS.out),
});

function picture(ctx, key) {
  const own = ctx.report.statistics[key];
  const balls = joined(ENDINGS, (ending) => joined(PLACES[ending.key](own[ending.field]), (place) => ball(place, ending.tone)));
  const counts = Object.fromEntries(ENDINGS.map((ending) => [ending.key, own[ending.field]]));
  const token = playerToken([TOKEN_ALONG, 0], CLASS_OF[key], initialOf(ctx.raw[key]));
  return courtSketch(balls + token, ctx.t.endingsCourtLabel({ name: ctx.names[key], ...counts }));
}

function tally(ctx, key) {
  const own = ctx.report.statistics[key];
  return `<ul class="tally" aria-hidden="true">${joined(ENDINGS, (ending) =>
    `<li class="${ending.tone}"><b class="ball-key ${ending.tone}"></b><b class="num">${own[ending.field]}</b><span>${ctx.t.endings[ending.key]}</span></li>`)}</ul>`;
}

function playerCourt(ctx, key) {
  const total = ctx.report.statistics[key].points_won;
  return `<div class="col"><h3><span class="pname ${CLASS_OF[key]}">${ctx.names[key]}</span> <small>${ctx.t.pointsWon(total)}</small></h3>${picture(ctx, key)}${tally(ctx, key)}</div>`;
}

/** A match marked at the simple level says who won each point, not how it ended: only a note is shown. */
export function endingsSection(ctx) {
  const { t, report } = ctx;
  const body = report.setup.isDetailed ? `<div class="duo courts">${joined(PLAYER_KEYS, (key) => playerCourt(ctx, key))}</div>` : `<p class="note">${t.simpleLevel}</p>`;
  return card({ id: 'endings', title: t.endingsTitle, hint: report.setup.isDetailed ? t.endingsHint : '', body, isWide: true });
}
