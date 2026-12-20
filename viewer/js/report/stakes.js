// What each entry of the log could decide, read again from a fresh match state: the points of the game before it
// and who held a game point or a set point. The replay keeps only whether a break or set point existed, not for whom.
import { MatchState } from '../export/match_state.js';
import { PLAYERS, PLAYER_NAMES } from '../export/rules.js';

function holders(has) {
  return PLAYERS.filter((player) => has(player)).map((player) => PLAYER_NAMES[player]);
}

function stakesNow(state) {
  return {
    score: state.points,
    gamePointFor: holders((player) => state.hasGamePoint(player)),
    setPointFor: holders((player) => state.hasSetPoint(player)),
  };
}

/** The stakes right before each replayed row, in the order of the rows. */
export function stakesOf(config, rows) {
  const state = new MatchState(config);
  return rows.map((row) => {
    const stakes = stakesNow(state);
    state.apply(row.slot.entry);
    return stakes;
  });
}
