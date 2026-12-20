// Players, match presets and the choices made before the first point (mirrors tools/tennis_export/rules.py).

export const ME = 0;
export const OPPONENT = 1;
export const PLAYERS = Object.freeze([ME, OPPONENT]);
export const PLAYER_NAMES = Object.freeze(['me', 'opponent']);

const ADVANTAGE_MARGIN = 2;
const DECIDING_POINT_MARGIN = 1;

export function opponentOf(player) {
  return OPPONENT - player;
}

function formatRules(name, setsToWin, gamesPerSet, tieBreakPoints, matchTieBreakPoints) {
  return Object.freeze({ name, setsToWin, gamesPerSet, tieBreakPoints, matchTieBreakPoints });
}

// Indexed by the format code of source/model/MatchFormat.mc. A set reaches its tie break at gamesPerSet games
// all (zero: the set is only a tie break); a matchTieBreakPoints of zero plays the deciding set out in full.
export const FORMATS = Object.freeze([
  formatRules('best_of_3', 2, 6, 7, 0),
  formatRules('best_of_3_match_tie_break', 2, 6, 7, 10),
  formatRules('one_set', 1, 6, 7, 0),
  formatRules('pro_set', 1, 8, 7, 0),
  formatRules('tie_break_only', 1, 0, 7, 0),
]);

export function matchConfig(rules, isNoAdvantage, firstServer) {
  return Object.freeze({
    rules,
    isNoAdvantage,
    firstServer,
    gameWinMargin: isNoAdvantage ? DECIDING_POINT_MARGIN : ADVANTAGE_MARGIN,
    /** The player who serves on a service turn: one game, or one point pair inside a tie break. */
    serverAt: (serviceTurn) => (firstServer + serviceTurn) % PLAYERS.length,
  });
}
