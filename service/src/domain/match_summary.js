// The few facts of a saved match that its list row, the trends and the comparison need, taken from the very report
// the page shows (viewer/js/report/model.js), so every number agrees with the cards.
import { buildReport } from '../../../viewer/js/report/model.js';

const PERCENT = 100;
const SECONDS_PER_MINUTE = 60;
export const RESULTS = Object.freeze({ won: 'won', lost: 'lost', open: 'open', practice: 'practice' });

function share(part, whole) {
  return whole > 0 ? Math.round((part * PERCENT) / whole) : null;
}

function minutesOf(report) {
  return Math.round(report.activity.elapsedSeconds / SECONDS_PER_MINUTE);
}

function serveMetrics(own) {
  return {
    firstServeIn: own.first_serve_percent,
    firstServeWon: share(own.first_serve_points_won, own.first_serves_in),
    secondServeWon: share(own.second_serve_points_won, own.second_serve_points),
    serviceGamesWon: share(own.service_games_won, own.service_games_played),
  };
}

function pointMetrics(own, other) {
  return {
    pointsWon: share(own.points_won, own.points_won + other.points_won),
    breakPointsConverted: share(own.break_points_won, own.break_point_chances),
    breakPointsSaved: share(own.break_points_saved, own.break_points_faced),
    aces: own.aces,
    winners: own.winners,
    doubleFaults: own.double_faults,
    errors: own.errors_net + own.errors_out,
  };
}

function resultOf(score) {
  if (!score.finished) {
    return RESULTS.open;
  }
  return score.winner === 'me' ? RESULTS.won : RESULTS.lost;
}

function matchSummary(report) {
  const { me, opponent } = report.statistics;
  const metrics = { ...pointMetrics(me, opponent), ...serveMetrics(me), minutes: minutesOf(report) };
  return { kind: report.kind, result: resultOf(report.score), score: report.score.text, metrics };
}

function practiceSummary(report) {
  const { successPercent, shots } = report.totals;
  const metrics = { success: successPercent, shots, minutes: minutesOf(report) };
  return { kind: report.kind, result: RESULTS.practice, score: '', metrics };
}

const SUMMARIES = Object.freeze({ match: matchSummary, practice: practiceSummary });

/** The summary of a snapshot: kind, result, score text and the metrics of the watch owner. */
export function summarize(snapshot) {
  const report = buildReport(snapshot);
  return SUMMARIES[report.kind](report);
}
