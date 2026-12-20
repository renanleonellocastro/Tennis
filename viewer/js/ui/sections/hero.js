// The top of the report: the scoreboard, the result in a few words, the chips of each player and the numbers of
// the watch, which belong to its owner only.
import { CLASS_OF, PLAYER_KEYS, otherKey } from '../context.js';
import { joined } from '../html.js';
import { card, watchBadge } from './card.js';
import { chipList } from './chips.js';

const METERS_PER_KM = 1000;

function setFor(set, key) {
  const games = `${set.games[PLAYER_KEYS.indexOf(key)]}-${set.games[PLAYER_KEYS.indexOf(otherKey(key))]}`;
  const points = set.tieBreakPoints;
  return points === null ? games : `${games}(${points[PLAYER_KEYS.indexOf(key)]}-${points[PLAYER_KEYS.indexOf(otherKey(key))]})`;
}

/** The result told from the side of the winner, as people say it: "won 6-1 6-0". */
function resultLine({ report, t, names }) {
  if (report.points.length === 0) {
    return t.leadEmpty;
  }
  if (!report.score.finished) {
    return t.leadOpen({ score: report.score.text });
  }
  const winner = report.score.winner;
  return t.leadFinished({ winner: names[winner], score: report.sets.map((set) => setFor(set, winner)).join(' ') });
}

/** The sets of the board: every closed set, then the open one when the match stopped in the middle of it. */
function boardColumns({ report, t }) {
  const closed = report.sets.map((set) => ({ title: t.boardSet(set.number), games: set.games }));
  const isOpen = !report.score.finished && (report.sets.length === 0 || report.score.currentGames.some(Boolean));
  return isOpen ? [...closed, { title: t.boardNow, games: report.score.currentGames }] : closed;
}

function boardRow(ctx, columns, key) {
  const index = PLAYER_KEYS.indexOf(key);
  const won = ctx.report.score.winner === key ? `<span class="won">${ctx.t.boardWon}</span>` : '';
  const cells = joined(columns, (column) => `<td class="${column.games[index] > column.games[1 - index] ? 'w' : ''}">${column.games[index]}</td>`);
  return `<tr><th scope="row" class="nm"><span class="sw ${CLASS_OF[key]}"></span>${ctx.names[key]}${won}</th>${cells}</tr>`;
}

function board(ctx) {
  const columns = boardColumns(ctx);
  const head = joined(columns, (column) => `<th scope="col">${column.title}</th>`);
  const rows = joined(PLAYER_KEYS, (key) => boardRow(ctx, columns, key));
  return `<div class="board" role="group" aria-label="${ctx.t.boardLabel(ctx.report.score.text)}"><table><thead><tr><th scope="col"><span class="visually-hidden">${ctx.t.boardPlayer}</span></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function setupLine({ report, t }) {
  const { setup } = report;
  const parts = [t.formats[setup.format], setup.isNoAdvantage ? t.noAdvantage : null, t.surfaces[setup.surface], t.kinds[setup.kind]];
  return parts.filter(Boolean).join(' · ');
}

function playerChips(ctx) {
  const rows = joined(PLAYER_KEYS, (key) => {
    const chips = chipList(ctx, key);
    return chips ? `<div class="who"><span class="pname ${CLASS_OF[key]}">${ctx.names[key]}</span>${chips}</div>` : '';
  });
  return rows ? `<div class="verdicts">${rows}</div>` : '';
}

function kpi(value, unit, label) {
  return `<div class="kpi"><b class="num">${value}<small>${unit}</small></b><span>${label}</span></div>`;
}

/** Under a kilometer the distance reads better in meters. */
function distanceKpi(meters, { t, format }) {
  const isShort = meters < METERS_PER_KM;
  return kpi(isShort ? format.number(meters) : format.km(meters), isShort ? t.unitMeters : t.unitKm, t.kpiDistance);
}

function kpiList(ctx) {
  const { report, t, format } = ctx;
  const { activity } = report;
  const heart = activity.heartRate;
  const items = [
    [activity.elapsedSeconds, () => kpi(format.minutes(activity.elapsedSeconds), t.unitMinutes, t.kpiDuration)],
    [activity.calories, () => kpi(format.number(activity.calories), t.unitKcal, t.kpiCalories)],
    [heart, () => kpi(heart.average, t.unitBpm, t.kpiHeartAverage)],
    [activity.steps || null, () => kpi(format.number(activity.steps), '', t.kpiSteps)],
    [activity.distanceM || null, () => distanceKpi(activity.distanceM, ctx)],
  ];
  return items.filter(([value]) => value !== null && value !== undefined).map(([, render]) => render()).join('');
}

/** The numbers only the watch measured, under the badge of its owner. */
function watchStrip(ctx) {
  return `<div class="watchstrip">${watchBadge(ctx)}<div class="kpis">${kpiList(ctx)}</div></div>`;
}

function missingNote({ report, t }) {
  return report.log.missing > 0 ? `<p class="warn">${t.missingEntries({ missing: report.log.missing })}</p>` : '';
}

export function matchHero(ctx) {
  const { t, names, format, report } = ctx;
  const title = t.matchTitle({ me: names.me, opponent: names.opponent });
  const meta = `<p class="meta">${[format.date(report.activity.start), setupLine(ctx)].filter(Boolean).join(' · ')}</p>`;
  const body = `${meta}<p class="result">${resultLine(ctx)}</p>${board(ctx)}${missingNote(ctx)}${playerChips(ctx)}${watchStrip(ctx)}`;
  return card({ id: 'score', title, hint: t.watchNote(names.me), body, isWide: true });
}

export function practiceHero(ctx) {
  const { t, format, report } = ctx;
  const { totals } = report;
  const percent = totals.successPercent === null ? '0%' : `${totals.successPercent}%`;
  const big = `<div class="bignum"><b class="num">${percent}</b><span>${t.practiceLead({ blocks: report.blocks.length, shots: totals.shots })}</span></div>`;
  return card({ id: 'score', title: t.practiceTitle({ date: format.date(report.activity.start) }), body: big + watchStrip(ctx), isWide: true });
}
