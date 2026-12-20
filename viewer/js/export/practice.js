// Reads a practice: one lap for each block, with the hits and misses counted while it was open
// (mirrors tools/tennis_export/practice.py).
import { FIELD } from './layout.js';
import { floorDivide } from './python_math.js';

const LAP_COUNT = 'num_laps';

/** The last laps of the file, as many as the session says: simulator files keep laps of thrown away activities. */
function sessionLaps(activity) {
  const count = activity.session.native[LAP_COUNT];
  return count === undefined ? activity.laps : activity.laps.slice(Math.max(activity.laps.length - count, 0));
}

function blockOf(number, lap) {
  const hits = lap.developer[FIELD.blockHits];
  const misses = lap.developer[FIELD.blockMisses] || 0;
  return Object.freeze({ number, hits, misses, shots: hits + misses, lap });
}

/** Saving closes the lap that was open; with nothing counted it is the rest after the last block, not a block. */
function withoutEmptyLast(blocks) {
  return blocks.at(-1).shots === 0 ? blocks.slice(0, -1) : blocks;
}

/** The blocks in the order they were played; null when no lap carries the counters, so it is no practice. */
export function readPractice(activity) {
  const laps = sessionLaps(activity).filter((lap) => lap.developer[FIELD.blockHits] !== undefined);
  if (laps.length === 0) {
    return null;
  }
  return withoutEmptyLast(laps.map((lap, index) => blockOf(index + 1, lap)));
}

/** A whole percent rounded half up, as the watch shows it; null when nothing was counted. */
export function successPercent(hits, shots) {
  return shots === 0 ? null : floorDivide(200 * hits + shots, 2 * shots);
}
