// The summary the watch stored in the activity, untouched: it does not depend on the point log
// (mirrors tools/tennis_export/watch_summary.py).
import { FIELD } from './layout.js';
import { PLAYERS, PLAYER_NAMES } from './rules.js';
import { STAT_NAMES } from './statistics.js';

const STATISTICS_COUNT = STAT_NAMES.length * PLAYERS.length;
const GAMES_END = PLAYERS.length;
const SET_SCORE_COUNT = GAMES_END * 2;

function playerCounts(counts, player) {
  return Object.fromEntries(STAT_NAMES.map((name, stat) => [name, counts[stat * PLAYERS.length + player]]));
}

/** The counters by player and name, or null when the field is missing or has another size. */
function storedStatistics(counts) {
  if (!Array.isArray(counts) || counts.length !== STATISTICS_COUNT) {
    return null;
  }
  return Object.fromEntries(PLAYER_NAMES.map((name, player) => [name, playerCounts(counts, player)]));
}

/** The score the lap carries, or null for a lap without one. */
function storedSetScore(lap) {
  const score = lap.developer[FIELD.setScore];
  if (!Array.isArray(score) || score.length !== SET_SCORE_COUNT) {
    return null;
  }
  return { games: score.slice(0, GAMES_END), tie_break_points: score.slice(GAMES_END) };
}

export function watchSummaryDocument(activity) {
  const { developer } = activity.session;
  return {
    final_score: developer[FIELD.finalScore] ?? null,
    statistics: storedStatistics(developer[FIELD.statistics]),
    set_scores: activity.laps.map(storedSetScore),
  };
}
