// Where the points came from: own winning shots or errors of the other player, and how each player's points ended.
import { CLASS_OF, PLAYER_KEYS, otherKey } from '../context.js';
import { joined } from '../html.js';

const ENDING_PARTS = Object.freeze([
  ['winners', 'e-winner'], ['aces', 'e-ace'], ['errorsNet', 'e-net'], ['errorsOut', 'e-out'], ['doubleFaults', 'e-df'],
]);
const ENDING_FIELDS = Object.freeze({ winners: 'winners', aces: 'aces', errorsNet: 'errors_net', errorsOut: 'errors_out', doubleFaults: 'double_faults' });

function ownPoints(own) {
  return own.winners + own.aces;
}

function errorsOf(own) {
  return own.errors_net + own.errors_out + own.double_faults;
}

/** One stacked bar; parts with nothing are left out and each part shows its count. */
function stack(parts) {
  const total = parts.reduce((sum, [count]) => sum + count, 0) || 1;
  return `<div class="stack">${joined(parts.filter(([count]) => count > 0), ([count, className, label]) =>
    `<span class="${className}" style="width:${((count / total) * 100).toFixed(1)}%" title="${label}: ${count}">${count}</span>`)}</div>`;
}

function stackRow(ctx, key, text, parts) {
  return `<div class="stackrow"><div class="top"><span class="pname ${CLASS_OF[key]}">${ctx.names[key]}</span><span>${text}</span></div>${stack(parts)}</div>`;
}

function originRow(ctx, key) {
  const { statistics } = ctx.report;
  const own = ownPoints(statistics[key]);
  const gifts = errorsOf(statistics[otherKey(key)]);
  const text = ctx.t.originRow({ points: statistics[key].points_won, own, gifts });
  return stackRow(ctx, key, text, [[own, 'e-winner', ctx.t.originOwn], [gifts, 'e-out', ctx.t.originGift]]);
}

function endingRow(ctx, key) {
  const own = ctx.report.statistics[key];
  const parts = ENDING_PARTS.map(([name, className]) => [own[ENDING_FIELDS[name]], className, ctx.t.endings[name]]);
  return stackRow(ctx, key, ctx.t.endingsRow({ total: ownPoints(own) + errorsOf(own) }), parts);
}

function keys(items) {
  return `<div class="keys">${joined(items, ([className, label]) => `<span><b class="${className}"></b>${label}</span>`)}</div>`;
}

function leadText({ t, names, report }) {
  const { me, opponent } = report.statistics;
  return t.originLead({ me: names.me, opponent: names.opponent, theirGifts: errorsOf(me), myGifts: errorsOf(opponent), myPoints: me.points_won, theirPoints: opponent.points_won });
}

function columns(ctx) {
  const { t } = ctx;
  const origin = `<div><h3>${t.originWonTitle}</h3>${joined(PLAYER_KEYS, (key) => originRow(ctx, key))}${keys([['e-winner', t.originOwn], ['e-out', t.originGift]])}</div>`;
  const endings = `<div><h3>${t.endingsTitle}</h3>${joined(PLAYER_KEYS, (key) => endingRow(ctx, key))}${keys(ENDING_PARTS.map(([name, className]) => [className, t.endings[name]]))}</div>`;
  return `<div class="two">${origin}${endings}</div>`;
}

/** A match marked at the simple level says who won each point, not how it ended: only a note is shown. */
export function originSection(ctx) {
  const { t, report } = ctx;
  const body = report.setup.isDetailed ? `<p class="sub">${leadText(ctx)}</p>${columns(ctx)}` : `<p class="note">${t.simpleLevel}</p>`;
  return `<section class="band" id="origin"><div class="in"><h2>${t.originTitle}</h2>${body}</div></section>`;
}
