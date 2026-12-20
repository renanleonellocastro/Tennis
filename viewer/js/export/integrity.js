// Compares what the watch stored next to each entry and in its summary with what the replay derives
// (mirrors tools/tennis_export/integrity.py).
import { FIELD, MAX_STORED_POINTS } from './layout.js';

function sameList(first, second) {
  return JSON.stringify(first) === JSON.stringify(second);
}

/** The replayed score as the watch packs it: point counts stop at the largest value that fits. */
function storedForm(score) {
  const points = score.points.map((count) => Math.min(count, MAX_STORED_POINTS));
  return { points, games: score.games, sets: score.sets };
}

function agrees(row) {
  const { slot, situation } = row;
  const stored = [slot.server, slot.isSecondServe, slot.isTieBreak, slot.score];
  return sameList(stored, [situation.server, situation.isSecondServe, situation.isTieBreak, storedForm(row.score)]);
}

function statisticsMatch(session, counts) {
  const stored = session.developer[FIELD.statistics];
  return stored === undefined ? null : sameList([stored].flat(), counts);
}

/** True for a lap of a set that has no game yet: a short lap after an app close never closed a set. */
function isEmpty(lap) {
  const score = lap.developer[FIELD.setScore];
  return score !== undefined && ![score].flat().some(Boolean);
}

function storedSetForm(score) {
  return [...score.games, ...score.tieBreakPoints];
}

/** Each closed set is compared with the lap that closed it, the last of its laps that saw a game. */
function setScoresMatch(setLaps, scores) {
  const closing = (setLaps ?? []).map((laps) => laps.filter((lap) => !isEmpty(lap)).at(-1)).filter(Boolean);
  const stored = closing.filter((lap) => FIELD.setScore in lap.developer).map((lap) => [lap.developer[FIELD.setScore]].flat());
  return stored.length > 0 ? sameList(stored, scores.map(storedSetForm)) : null;
}

/** Empty list and true (or null when the watch stored nothing to compare) mean the two sides agree. */
export function integrityDocument(match, activity, setLaps) {
  return {
    score_mismatches: match.replay.rows.filter((row) => !agrees(row)).map((row) => row.slot.sequence),
    statistics_match: statisticsMatch(activity.session, match.replay.statistics.counts),
    set_scores_match: setScoresMatch(setLaps, match.replay.state.setScores),
  };
}
