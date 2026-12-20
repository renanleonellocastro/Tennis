// The top of the report: title, a sentence with the result, the scoreboard and the key numbers of the activity.
import { joined } from '../html.js';
import { CLASS_OF, PLAYER_KEYS, otherKey } from '../context.js';

const COURT_LINES =
  '<svg class="bg" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="3"><rect x="120" y="80" width="960" height="340"/><line x1="120" y1="122" x2="1080" y2="122"/><line x1="120" y1="378" x2="1080" y2="378"/><line x1="342" y1="122" x2="342" y2="378"/><line x1="858" y1="122" x2="858" y2="378"/><line x1="342" y1="250" x2="858" y2="250"/><line x1="600" y1="60" x2="600" y2="440" stroke-width="6"/></g></svg>';

function setFor(set, key) {
  const games = `${set.games[PLAYER_KEYS.indexOf(key)]}-${set.games[PLAYER_KEYS.indexOf(otherKey(key))]}`;
  const points = set.tieBreakPoints;
  return points === null ? games : `${games}(${points[PLAYER_KEYS.indexOf(key)]}-${points[PLAYER_KEYS.indexOf(otherKey(key))]})`;
}

function pointsPlayed(statistics) {
  return statistics.me.points_won + statistics.opponent.points_won;
}

/** The result told from the side of the winner, as people say it: "won 6-1 6-0". */
function lead(ctx) {
  const { report, t, format } = ctx;
  const minutes = format.minutes(report.activity.elapsedSeconds ?? 0);
  const total = pointsPlayed(report.statistics);
  if (report.points.length === 0) {
    return t.leadEmpty;
  }
  if (!report.score.finished) {
    return t.leadOpen({ score: report.score.text, minutes, total });
  }
  return finishedLead(ctx, minutes, total);
}

function finishedLead({ report, t, names }, minutes, total) {
  const winner = report.score.winner;
  const score = report.sets.map((set) => setFor(set, winner)).join(' ');
  const straight = report.sets.every((set) => set.winner === winner);
  return t.leadFinished({ winner: names[winner], straight, score, minutes, won: report.statistics[winner].points_won, total });
}

function kpi(value, unit, label) {
  return `<div class="kpi"><div class="num">${value}${unit ? `<small>${unit}</small>` : ''}</div><div>${label}</div></div>`;
}

const METERS_PER_KM = 1000;

/** Under a kilometer the distance reads better in meters. */
function distanceKpi(meters, { t, format }) {
  const isShort = meters < METERS_PER_KM;
  return kpi(isShort ? format.number(meters) : format.km(meters), isShort ? t.unitMeters : t.unitKm, t.kpiDistance);
}

function kpis(ctx) {
  const { report, t, format, names } = ctx;
  const { activity } = report;
  const heart = activity.heartRate;
  const items = [
    [activity.elapsedSeconds, () => kpi(format.minutes(activity.elapsedSeconds), t.unitMinutes, t.kpiDuration)],
    [activity.calories, () => kpi(format.number(activity.calories), t.unitKcal, t.kpiCalories(names.me))],
    [heart, () => kpi(heart.average, t.unitBpm, t.kpiHeartAverage)],
    [heart, () => kpi(heart.max, t.unitBpm, t.kpiHeartMax)],
    [activity.steps || null, () => kpi(format.number(activity.steps), '', t.kpiSteps)],
    [activity.distanceM || null, () => distanceKpi(activity.distanceM, ctx)],
  ];
  return items.filter(([value]) => value !== null && value !== undefined).map(([, render]) => render()).join('');
}

/** The sets of the board: every closed set, then the open one when the match stopped in the middle of it. */
function boardColumns({ report, t }) {
  const closed = report.sets.map((set) => ({ title: t.boardSet(set.number), games: set.games }));
  const isOpen = !report.score.finished && (report.sets.length === 0 || report.score.currentGames.some(Boolean));
  return isOpen ? [...closed, { title: t.boardNow, games: report.score.currentGames }] : closed;
}

function boardRow(ctx, columns, key) {
  const index = PLAYER_KEYS.indexOf(key);
  const won = ctx.report.score.winner === key ? ` <span class="won">${ctx.t.boardWon}</span>` : '';
  const cells = joined(columns, (column) => `<td class="${column.games[index] > column.games[1 - index] ? 'w' : ''}">${column.games[index]}</td>`);
  return `<tr><th scope="row" class="nm"><span class="sw ${CLASS_OF[key]}"></span>${ctx.names[key]}${won}</th>${cells}</tr>`;
}

function setupLine({ report, t }) {
  const { setup } = report;
  const parts = [t.formats[setup.format], setup.isNoAdvantage ? t.noAdvantage : null, t.surfaces[setup.surface], t.kinds[setup.kind]];
  return parts.filter(Boolean).join(', ');
}

function boardMeta(ctx) {
  const { report, t, format } = ctx;
  const sets = joined(report.sets, (set) =>
    `<span>${t.boardSetMeta({ number: set.number, minutes: format.minutes(set.durationSeconds), steps: set.steps === null ? null : format.number(set.steps) })}</span>`);
  return `${sets}<span>${setupLine(ctx)}</span>`;
}

function board(ctx) {
  const columns = boardColumns(ctx);
  const head = joined(columns, (column) => `<th scope="col">${column.title}</th>`);
  const rows = joined(PLAYER_KEYS, (key) => boardRow(ctx, columns, key));
  return `<div class="board" role="group" aria-label="${ctx.t.boardLabel(ctx.report.score.text)}"><table><thead><tr><th scope="col">${ctx.t.boardPlayer}</th>${head}</tr></thead><tbody>${rows}</tbody></table><div class="meta">${boardMeta(ctx)}</div></div>`;
}

function missingNote({ report, t }) {
  return report.log.missing > 0 ? `<p class="warn">${t.missingEntries({ missing: report.log.missing })}</p>` : '';
}

export function matchHero(ctx) {
  const { t, names, format, report } = ctx;
  const title = t.matchTitle({ me: names.me, opponent: names.opponent, date: format.date(report.activity.start) });
  return `<section class="band hero" id="score">${COURT_LINES}<div class="in"><div><h1>${title}</h1><p>${lead(ctx)}</p>${missingNote(ctx)}<div class="kpis">${kpis(ctx)}</div></div>${board(ctx)}</div></section>`;
}

export function practiceHero(ctx) {
  const { t, format, report } = ctx;
  const { totals } = report;
  const percent = totals.successPercent === null ? '0%' : `${totals.successPercent}%`;
  const minutes = format.minutes(report.activity.elapsedSeconds ?? 0);
  const leadText = t.practiceLead({ blocks: report.blocks.length, shots: totals.shots, percent, minutes });
  return `<section class="band hero" id="score">${COURT_LINES}<div class="in solo"><div><h1>${t.practiceTitle({ date: format.date(report.activity.start) })}</h1><p>${leadText}</p><div class="kpis">${kpis(ctx)}</div></div></div></section>`;
}
