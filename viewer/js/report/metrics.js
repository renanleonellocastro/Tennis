// The comparison of the two players: the metrics side by side, who did better in each, and the strengths and
// weaknesses picked from them. Texts are left to the language files; this module only decides.
import { PLAYER_NAMES } from '../export/rules.js';

// A difference counts as a strength or a weakness from this share of the larger value (or of 100%).
const NOTABLE = 0.15;
// Counts this small, or rates over this few attempts, say nothing about a player.
const MIN_SAMPLE = 3;
const STEADY_FIRST_SERVE = 0.9;
const MAX_ITEMS = 4;
const MIN_STRENGTHS = 3;
const ERRORS_TO_WINNERS = 1.5;
const WEIGHT_BALANCE = 0.9;
const WEIGHT_STEADY = 0.2;
const WEIGHT_SERVE_BREAK = 0.03;
const WEIGHT_EVEN = 0.01;
const HALF = 0.5;

const count = (read) => (own) => ({ count: read(own) });
const ratio = (read) => (own, other) => {
  const [part, whole] = read(own, other);
  return { count: part, of: whole };
};

export const METRICS = Object.freeze([
  { group: 'points', key: 'pointsWon', read: count((s) => s.points_won) },
  { group: 'points', key: 'winners', read: count((s) => s.winners + s.aces), detailed: true },
  { group: 'points', key: 'errorsNet', read: count((s) => s.errors_net), lowerIsBetter: true, detailed: true },
  { group: 'points', key: 'errorsOut', read: count((s) => s.errors_out), lowerIsBetter: true, detailed: true },
  { group: 'points', key: 'longestRun', read: count((s) => s.longest_run) },
  { group: 'serve', key: 'firstServeIn', read: ratio((s) => [s.first_serves_in, s.service_points]) },
  { group: 'serve', key: 'firstServeWon', read: ratio((s) => [s.first_serve_points_won, s.first_serves_in]) },
  { group: 'serve', key: 'secondServeWon', read: ratio((s) => [s.second_serve_points_won, s.second_serve_points]) },
  { group: 'serve', key: 'aces', read: count((s) => s.aces), detailed: true },
  { group: 'serve', key: 'doubleFaults', read: count((s) => s.double_faults), lowerIsBetter: true },
  { group: 'serve', key: 'serviceGamesWon', read: ratio((s) => [s.service_games_won, s.service_games_played]) },
  { group: 'pressure', key: 'breakPointsWon', read: ratio((s) => [s.break_points_won, s.break_point_chances]) },
  { group: 'pressure', key: 'breakPointsSaved', read: ratio((s) => [s.break_points_saved, s.break_points_faced]) },
  { group: 'pressure', key: 'returnGamesWon', read: ratio((s) => [s.return_games_won, s.return_games_played]) },
]);

export function otherPlayer(player) {
  return player === PLAYER_NAMES[0] ? PLAYER_NAMES[1] : PLAYER_NAMES[0];
}

/** A count, or a rate with its parts; the rate is null when there was nothing to divide. */
export function measure(metric, statistics, player) {
  const result = metric.read(statistics[player], statistics[otherPlayer(player)]);
  const isRatio = result.of !== undefined;
  const value = isRatio ? (result.of === 0 ? null : result.count / result.of) : result.count;
  return { ...result, isRatio, value };
}

/** The player who did better on a metric, or null for a tie or a metric one of them never had. */
export function betterPlayer(metric, mine, theirs) {
  if (mine.value === null || theirs.value === null || mine.value === theirs.value) {
    return null;
  }
  const isMineBetter = metric.lowerIsBetter ? mine.value < theirs.value : mine.value > theirs.value;
  return isMineBetter ? PLAYER_NAMES[0] : PLAYER_NAMES[1];
}

function isTooSmall(mine, theirs) {
  if (mine.isRatio) {
    return mine.of < MIN_SAMPLE || theirs.of < MIN_SAMPLE;
  }
  return Math.max(mine.value, theirs.value) < MIN_SAMPLE;
}

/** How much better (positive) or worse (negative) a player did, on a common scale; null when it says nothing. */
export function advantage(metric, mine, theirs) {
  if (mine.value === null || theirs.value === null || isTooSmall(mine, theirs)) {
    return null;
  }
  const difference = mine.value - theirs.value;
  const relative = mine.isRatio ? difference : difference / Math.max(mine.value, theirs.value);
  return metric.lowerIsBetter ? -relative : relative;
}

/** The metrics the match recorded: how points ended exists only at the detailed level. */
export function shownMetrics(isDetailed) {
  return METRICS.filter((metric) => isDetailed || !metric.detailed);
}

function judged(metric, statistics, player) {
  const mine = measure(metric, statistics, player);
  const theirs = measure(metric, statistics, otherPlayer(player));
  return { metric, mine, theirs, edge: advantage(metric, mine, theirs) };
}

function classify({ metric, mine, theirs, edge }) {
  const item = { key: metric.key, mine, theirs };
  if (edge >= NOTABLE) {
    return [{ ...item, tone: 'good', weight: edge }];
  }
  if (edge <= -NOTABLE) {
    return [{ ...item, tone: 'bad', weight: -edge }];
  }
  const isSteadyServe = metric.key === 'firstServeIn' && mine.value >= STEADY_FIRST_SERVE;
  return isSteadyServe ? [{ ...item, tone: 'good', weight: WEIGHT_STEADY }] : evenItem(metric, item);
}

/** Errors at the same level as the other player are worth saying when there is little else good to say. */
function evenItem(metric, item) {
  return metric.lowerIsBetter ? [{ ...item, tone: 'even', weight: WEIGHT_EVEN }] : [];
}

function balanceItem(own) {
  const errors = own.errors_net + own.errors_out + own.double_faults;
  const winners = own.winners + own.aces;
  if (errors > ERRORS_TO_WINNERS * winners) {
    return [{ key: 'moreErrors', tone: 'bad', weight: WEIGHT_BALANCE, errors, winners }];
  }
  return winners > errors ? [{ key: 'moreWinners', tone: 'good', weight: WEIGHT_BALANCE, errors, winners }] : [];
}

/** A break in a match where the player broke less than half the time, and a lost serve in one he mostly held. */
function serveItems(own) {
  const broke = own.break_points_won;
  const isRareBreak = broke > 0 && broke / own.break_point_chances < HALF;
  const lost = own.service_games_played - own.service_games_won;
  const isRareLoss = lost > 0 && own.service_games_won / own.service_games_played >= HALF;
  const items = isRareBreak ? [{ key: 'brokeServe', tone: 'good', weight: WEIGHT_SERVE_BREAK, count: broke }] : [];
  const games = own.service_games_played;
  return isRareLoss ? [...items, { key: 'lostServe', tone: 'bad', weight: WEIGHT_SERVE_BREAK, count: lost, games }] : items;
}

function strongest(items) {
  return [...items].sort((first, second) => second.weight - first.weight).slice(0, MAX_ITEMS);
}

/** The strengths and weaknesses of one player, at most four of each, the clearest first. */
export function verdicts(statistics, player, isDetailed) {
  const judgedItems = shownMetrics(isDetailed).map((metric) => judged(metric, statistics, player)).filter((item) => item.edge !== null);
  const own = statistics[player];
  const items = [...judgedItems.flatMap(classify), ...(isDetailed ? balanceItem(own) : []), ...serveItems(own)];
  const good = items.filter((item) => item.tone === 'good');
  const even = items.filter((item) => item.tone === 'even');
  return { strengths: strongest(good.length < MIN_STRENGTHS ? [...good, ...even] : good), weaknesses: strongest(items.filter((item) => item.tone === 'bad')) };
}
