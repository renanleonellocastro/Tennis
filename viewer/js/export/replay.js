// Replays a point log with the rules of the watch engine (mirrors tools/tennis_export/replay.py).
import { StatisticsCollector, situationBefore } from './collector.js';
import { MatchState, Outcome, hasOutcome } from './match_state.js';
import { ME, OPPONENT } from './rules.js';

/** The score right after an entry: a closed game shows 0 and 0, a closed set shows no games. */
function scoreAfter(state) {
  return Object.freeze({
    displayPoints: [state.displayPoints(ME), state.displayPoints(OPPONENT)],
    points: state.points,
    games: state.games,
    sets: state.sets,
  });
}

function applySlot(state, collector, slot) {
  const situation = situationBefore(state, slot.entry);
  const outcome = state.apply(slot.entry);
  collector.record(situation, slot.entry, outcome);
  return Object.freeze({ slot, situation, outcome, score: scoreAfter(state), isPoint: hasOutcome(outcome, Outcome.POINT) });
}

/** Entries that follow the point that ends the match are left out, as on the watch. */
export function replay(config, slots) {
  const state = new MatchState(config);
  const collector = new StatisticsCollector();
  const rows = [];
  for (const slot of slots) {
    if (state.isFinished) {
      break;
    }
    rows.push(applySlot(state, collector, slot));
  }
  return Object.freeze({ config, rows, state, statistics: collector.statistics });
}
