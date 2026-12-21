// The numbers of a saved match that the history, the trends and the comparison show. Each says whether a higher
// value is better, so a comparison can mark the best match, and whether it is a share or a count.
export const UNITS = Object.freeze({ percent: 'percent', count: 'count', minutes: 'minutes' });

function metric(key, unit, isHigherBetter = true) {
  return Object.freeze({ key, unit, isHigherBetter });
}

export const MATCH_METRICS = Object.freeze([
  metric('pointsWon', UNITS.percent),
  metric('firstServeIn', UNITS.percent),
  metric('firstServeWon', UNITS.percent),
  metric('secondServeWon', UNITS.percent),
  metric('serviceGamesWon', UNITS.percent),
  metric('breakPointsConverted', UNITS.percent),
  metric('breakPointsSaved', UNITS.percent),
  metric('aces', UNITS.count),
  metric('winners', UNITS.count),
  metric('doubleFaults', UNITS.count, false),
  metric('errors', UNITS.count, false),
  metric('minutes', UNITS.minutes),
]);

export const PRACTICE_METRICS = Object.freeze([metric('success', UNITS.percent), metric('shots', UNITS.count), metric('minutes', UNITS.minutes)]);

/** The metrics drawn as trends on the history page, the ones that say most about the level of play. */
export const TREND_KEYS = Object.freeze(['pointsWon', 'firstServeIn', 'firstServeWon', 'breakPointsConverted']);

export function metricsOfKind(kind) {
  return kind === 'practice' ? PRACTICE_METRICS : MATCH_METRICS;
}
