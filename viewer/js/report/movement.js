// How the watch owner moved: steps and meters of each set from the laps of the watch, and the share of time in
// each zone of the court while serving and while returning, from the GPS positions folded to one end.
import { foldedTrack, gameAt, zoneShares } from './court.js';

const ROLES = Object.freeze(['serve', 'return']);

function gamesIn(set) {
  return set.games[0] + set.games[1];
}

/** The sets the watch measured, with the steps of an average game of each; null when it measured none. */
export function setMotion(report) {
  const measured = report.sets.filter((set) => set.steps !== null && gamesIn(set) > 0);
  if (measured.length === 0) {
    return null;
  }
  return measured.map((set) => ({ number: set.number, steps: set.steps, distanceM: set.distanceM, stepsPerGame: set.steps / gamesIn(set) }));
}

function roleAt(games, position) {
  const game = games[gameAt(games, position.time)];
  if (game.isTieBreak || position.time > games.at(-1).endTime) {
    return null;
  }
  return game.server === 'me' ? 'serve' : 'return';
}

function positionsByRole(track, games) {
  const folded = foldedTrack(track, games);
  const roles = folded.map((position) => roleAt(games, position));
  return Object.fromEntries(ROLES.map((role) => [role, folded.filter((_, index) => roles[index] === role)]));
}

/** The zone shares while the owner served and while the owner returned; null unless the GPS saw both. */
export function zonesByRole(report) {
  const { games, track } = report;
  if (track.length === 0 || games.length === 0) {
    return null;
  }
  const positions = positionsByRole(track, games);
  const hasBoth = ROLES.every((role) => positions[role].length > 0);
  return hasBoth ? Object.fromEntries(ROLES.map((role) => [role, zoneShares(positions[role])])) : null;
}
