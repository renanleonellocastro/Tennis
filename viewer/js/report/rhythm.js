// The time of the match as the point log tells it: how long each set and game lasted and the pace between points.
// The first game of a later set also holds the rest after the set before it, so the game facts leave it out.
function isAfterRest(game) {
  return game.set > 1 && game.game === 1;
}

function longest(games) {
  return games.reduce((found, game) => (game.durationSeconds > found.durationSeconds ? game : found));
}

/** Null for a match without a closed game, which has no rhythm to tell. */
export function rhythmFacts(report) {
  const games = report.games.filter((game) => !isAfterRest(game));
  if (games.length === 0) {
    return null;
  }
  const total = games.reduce((sum, game) => sum + game.durationSeconds, 0);
  return {
    sets: report.sets.map((set) => ({ number: set.number, seconds: set.durationSeconds })),
    averageGame: total / games.length,
    longestGame: longest(games),
    betweenPoints: report.statistics.average_seconds_between_points,
  };
}
