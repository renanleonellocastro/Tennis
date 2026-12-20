// Where the balls out went: the side of each one, counted for the player who hit it
// (mirrors tools/tennis_export/out_sides.py).
import { ENDING_ERROR_OUT, OUT_SIDE_NAMES } from './layout.js';
import { PLAYERS, PLAYER_NAMES, opponentOf } from './rules.js';

const UNKNOWN = OUT_SIDE_NAMES[0];
// The order of the counts in match.json: the sides first, then the balls out without one.
export const COUNT_ORDER = Object.freeze([...OUT_SIDE_NAMES.slice(1), UNKNOWN]);

function isBallOut(row) {
  return row.isPoint && !row.slot.entry.isFault && row.slot.entry.ending === ENDING_ERROR_OUT;
}

/** The side of a ball out, unknown for a code this version does not know; null for any other entry. */
export function outSideName(row) {
  if (!isBallOut(row)) {
    return null;
  }
  return OUT_SIDE_NAMES[row.slot.outSide] ?? UNKNOWN;
}

/** For each player, how many of the balls out that player hit went to each side. */
export function outSidesDocument(rows) {
  const counts = Object.fromEntries(
    PLAYERS.map((player) => [PLAYER_NAMES[player], Object.fromEntries(COUNT_ORDER.map((side) => [side, 0]))]),
  );
  for (const row of rows) {
    const side = outSideName(row);
    if (side !== null) {
      counts[PLAYER_NAMES[opponentOf(row.situation.winner)]][side] += 1;
    }
  }
  return counts;
}
