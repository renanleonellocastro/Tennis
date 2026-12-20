// How each game went, point by point: comebacks from two points down, leads of 40-15 or better that slipped away
// and games won without losing a point. Tie breaks are left out: their scores do not read as 15, 30 and 40.
import { otherPlayer } from './metrics.js';
import { isWonBy, playedPoints, scoreFor, tally } from './tally.js';

const COMEBACK_DEFICIT = 2;
const GAME_POINT_SCORE = 3;
const SAFE_LEAD = 2;

/** Every closed regular game with the points played in it, in order. */
export function regularGames(report) {
  const played = playedPoints(report.points);
  return report.games.filter((game) => !game.isTieBreak).map((game) => ({
    ...game,
    points: played.filter((point) => point.set === game.set && point.game === game.game),
  }));
}

function hasTrailed(game, key) {
  return game.points.some((point) => {
    const [own, other] = scoreFor(point.score, key);
    return other - own >= COMEBACK_DEFICIT;
  });
}

function hasLedSafely(game, key) {
  return game.points.some((point) => {
    const [own, other] = scoreFor(point.score, key);
    return own >= GAME_POINT_SCORE && own - other >= SAFE_LEAD;
  });
}

function isLoveGame(game) {
  return !game.points.some((point) => point.winner !== game.winner);
}

/** Games won after trailing 0-30, 15-40 or worse, and games lost after leading 40-15 or better. */
export function gameTurns(report, key) {
  const games = regularGames(report);
  return {
    comebacks: tally(games.filter((game) => hasTrailed(game, key)), isWonBy(key)),
    leadsLost: tally(games.filter((game) => hasLedSafely(game, key)), isWonBy(otherPlayer(key))),
  };
}

/** Service games held and return games broken without losing a point. */
export function loveGames(report, key) {
  const games = regularGames(report);
  const isLoveWin = (game) => game.winner === key && isLoveGame(game);
  return {
    holds: tally(games.filter((game) => game.server === key), isLoveWin),
    breaks: tally(games.filter((game) => game.server !== key), isLoveWin),
  };
}
