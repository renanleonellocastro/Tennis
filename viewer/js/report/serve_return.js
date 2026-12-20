// Points won when serving and when returning, and every point of the match, for one player.
import { isWonBy, playedPoints, tally } from './tally.js';

export function pointsByRole(report, key) {
  const played = playedPoints(report.points);
  const won = isWonBy(key);
  return {
    total: tally(played, won),
    serve: tally(played.filter((point) => point.server === key), won),
    return: tally(played.filter((point) => point.server !== key), won),
  };
}
