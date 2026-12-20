// The serve: a court with the aces of each player landing in the service boxes of the other and the double faults
// stuck in the net, then the first serve as a row of balls and the service games each player held.
import { HALF_COURT_LENGTH, HALF_SINGLES_WIDTH, SERVICE_LINE } from '../../report/court.js';
import { betterPlayer, measure, METRICS } from '../../report/metrics.js';
import { CLASS_OF, PLAYER_KEYS } from '../context.js';
import { escapeHtml, joined } from '../html.js';
import { ball, courtSketch, playerToken, spread, stacked } from '../drawings/sketch.js';
import { card } from './card.js';

const BALLS_IN_METER = 10;
const SIDE = Object.freeze({ me: -1, opponent: 1 });
const TOKEN_ALONG = HALF_COURT_LENGTH + 1.9;
const BOX_MARGIN = 0.5;
const NET_GAP = 0.55;
const BALL_STEP = 1;
const METRIC_OF = Object.freeze(Object.fromEntries(METRICS.map((metric) => [metric.key, metric])));

export function initialOf(name) {
  return Array.from(name)[0] ?? '';
}

/** The service boxes of the other end, where the aces of a player land. */
function serviceBoxes(key) {
  const near = BOX_MARGIN * -SIDE[key];
  const far = (SERVICE_LINE - BOX_MARGIN) * -SIDE[key];
  return [[Math.min(near, far), Math.max(near, far)], [-HALF_SINGLES_WIDTH + BOX_MARGIN, HALF_SINGLES_WIDTH - BOX_MARGIN]];
}

function playerBalls(ctx, key) {
  const own = ctx.report.statistics[key];
  const aces = ctx.report.setup.isDetailed ? spread(own.aces, serviceBoxes(key)) : [];
  const faults = stacked(own.double_faults, { along: NET_GAP * SIDE[key], step: BALL_STEP * SIDE[key], across: [-HALF_SINGLES_WIDTH, HALF_SINGLES_WIDTH] });
  const token = playerToken([TOKEN_ALONG * SIDE[key], 0], CLASS_OF[key], initialOf(ctx.raw[key]));
  return joined(aces, (place) => ball(place, 'good')) + joined(faults, (place) => ball(place, 'out')) + token;
}

function courtPicture(ctx) {
  const { t, names, report } = ctx;
  const [mine, theirs] = [report.statistics.me, report.statistics.opponent];
  const label = t.serveCourtLabel({ me: names.me, myAces: mine.aces, myFaults: mine.double_faults, opponent: names.opponent, theirAces: theirs.aces, theirFaults: theirs.double_faults });
  return courtSketch(joined(PLAYER_KEYS, (key) => playerBalls(ctx, key)), label);
}

/** The first serves in as ten balls, the filled ones in the color of the player. */
function ballMeter(value, key, label) {
  const filled = Math.round((value ?? 0) * BALLS_IN_METER);
  const balls = Array.from({ length: BALLS_IN_METER }, (_, index) => `<i class="${index < filled ? CLASS_OF[key] : ''}"></i>`).join('');
  return `<span class="pips" role="img" aria-label="${escapeHtml(label)}">${balls}</span>`;
}

function measured(ctx, metricKey, key) {
  const metric = METRIC_OF[metricKey];
  const read = (player) => measure(metric, ctx.report.statistics, player);
  const isBest = betterPlayer(metric, read('me'), read('opponent')) === key;
  const mine = read(key);
  return { mine, isBest, text: mine.value === null ? ctx.t.noneYet : ctx.format.percent(mine.value) };
}

function stat(ctx, metricKey, key, extra = '') {
  const { mine, isBest, text } = measured(ctx, metricKey, key);
  const parts = mine.of === 0 ? '' : `<small>${mine.count}/${mine.of}</small>`;
  return `<div class="stat${isBest ? ' best' : ''}"><span class="lab">${ctx.t.serveStats[metricKey]}</span><b class="num ${CLASS_OF[key]}">${text}${parts}</b>${extra}</div>`;
}

/** One small tile for each service game: filled when held, hollow when broken. */
function heldTiles(ctx, key) {
  const games = ctx.report.games.filter((game) => game.server === key && !game.isTieBreak);
  const tiles = joined(games, (game) => `<i class="${game.winner === key ? `held ${CLASS_OF[key]}` : 'lost'}"></i>`);
  return games.length === 0 ? '' : `<span class="held-row" aria-hidden="true">${tiles}</span>`;
}

function column(ctx, key) {
  const firstIn = measure(METRIC_OF.firstServeIn, ctx.report.statistics, key);
  const meter = ballMeter(firstIn.value, key, ctx.t.serveStats.firstServeIn);
  const counts = ctx.t.serveCounts({ aces: ctx.report.statistics[key].aces, faults: ctx.report.statistics[key].double_faults, isDetailed: ctx.report.setup.isDetailed });
  const stats = stat(ctx, 'firstServeIn', key, meter) + stat(ctx, 'firstServeWon', key) + stat(ctx, 'serviceGamesWon', key, heldTiles(ctx, key));
  return `<div class="col"><h3 class="pname ${CLASS_OF[key]}">${ctx.names[key]}</h3><p class="counts">${counts}</p>${stats}</div>`;
}

function keys(ctx) {
  const { t, report } = ctx;
  const aces = report.setup.isDetailed ? `<span><b class="ball-key good"></b>${t.keyAce}</span>` : '';
  return `<div class="keys" aria-hidden="true">${aces}<span><b class="ball-key out"></b>${t.keyDoubleFault}</span></div>`;
}

export function serveSection(ctx) {
  const body = `${courtPicture(ctx)}${keys(ctx)}<div class="duo">${joined(PLAYER_KEYS, (key) => column(ctx, key))}</div>`;
  return card({ id: 'serve', title: ctx.t.serveTitle, body });
}
