// Says which laps were recorded while each closed set was played, from when the point log says the set ended
// (mirrors tools/tennis_export/set_laps.py).
import { entryTimes } from './entry_times.js';
import { Outcome, hasOutcome } from './match_state.js';

const LAP_START = 'start_time';
const LAP_TIMER = 'total_timer_time';

/** Files from the simulator repeat laps that lasted no time at all; nothing was played in those. */
function timedLaps(laps) {
  return laps.filter((lap) => lap.native[LAP_TIMER] !== 0);
}

function isKnown(value) {
  return value !== null && value !== undefined;
}

export function allKnown(values) {
  return values.every(isKnown) ? values : null;
}

function setEndTimes(rows, times) {
  return rows.filter((row) => hasOutcome(row.outcome, Outcome.SET)).map((row) => times.get(row.slot.sequence) ?? null);
}

/** The middle of the time the lap spent recording: the last lap ends at the save, long after the last point. */
function lapMoment(lap) {
  const start = lap.native[LAP_START];
  const timerSeconds = lap.native[LAP_TIMER];
  return isKnown(start) && isKnown(timerSeconds) ? start + timerSeconds / 2 : null;
}

function firstAtOrAfter(ordered, value) {
  const index = ordered.findIndex((item) => item >= value);
  return index < 0 ? ordered.length : index;
}

/** A lap belongs to the first set that ends at or after its moment; laps after the last end are left out. */
function grouped(laps, moments, setEnds) {
  const groups = setEnds.map(() => []);
  laps.forEach((lap, index) => groups[firstAtOrAfter(setEnds, moments[index])]?.push(lap));
  return groups;
}

/** The laps of each closed set, in set order; null when a set end or a lap cannot be placed in time. */
export function lapsBySet(rows, records, laps) {
  const timed = timedLaps(laps);
  const setEnds = allKnown(setEndTimes(rows, entryTimes(records)));
  const lapMoments = allKnown(timed.map(lapMoment));
  if (setEnds === null || lapMoments === null) {
    return null;
  }
  return grouped(timed, lapMoments, setEnds);
}

/** The sum of a lap field over the laps of a set; unknown without laps or when one lap lacks the value. */
export function lapTotal(laps, field) {
  const values = allKnown((laps ?? []).map((lap) => lap.developer[field] ?? null));
  return values && values.length > 0 ? values.reduce((sum, value) => sum + value, 0) : null;
}
