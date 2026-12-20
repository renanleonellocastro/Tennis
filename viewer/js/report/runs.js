// Runs and swings of one player: the most games won in a row, the most points of difference won back while
// behind, and the share of the points after which the player was ahead in that difference.
import { momentum } from './momentum.js';

const SIGN = Object.freeze({ me: 1, opponent: -1 });

export function longestGameRun(games, key) {
  const runs = games.reduce(({ best, current }, game) => {
    const next = game.winner === key ? current + 1 : 0;
    return { best: Math.max(best, next), current: next };
  }, { best: 0, current: 0 });
  return runs.best;
}

/** The point difference seen from the player: up when the player wins a point. */
function ownDifferences(points, key) {
  return momentum(points).map((item) => item.difference * SIGN[key]);
}

/** The climb from the lowest difference so far, counted only up to level: a comeback ends where the deficit does. */
export function biggestRecovery(points, key) {
  const climbs = ownDifferences(points, key).reduce(({ best, lowest }, difference) => {
    const low = Math.min(lowest, difference);
    return { best: Math.max(best, Math.min(difference, 0) - low), lowest: low };
  }, { best: 0, lowest: 0 });
  return climbs.best;
}

export function aheadShare(points, key) {
  const differences = ownDifferences(points, key);
  return differences.length === 0 ? 0 : differences.filter((difference) => difference > 0).length / differences.length;
}

export function runFacts(report, key) {
  return {
    points: report.statistics[key].longest_run,
    games: longestGameRun(report.games, key),
    recovery: biggestRecovery(report.points, key),
    ahead: aheadShare(report.points, key),
  };
}
