// Rebuilds the point log from the overlapping copies the records carry (mirrors tools/tennis_export/point_log.py).
import { decodeSlots, newestSequence } from './layout.js';

const FIRST_SEQUENCE = 1;

/** A record whose newest entry is older than entries seen before means those were undone. */
export function forgetUndone(latest, newest) {
  for (const sequence of [...latest.keys()].filter((known) => known > newest)) {
    latest.delete(sequence);
  }
}

/** The last slot seen for each sequence number, and the newest sequence number of the last record. */
export function collectSlots(values) {
  const latest = new Map();
  let newest = 0;
  for (const words of values) {
    newest = newestSequence(words);
    forgetUndone(latest, newest);
    for (const slot of decodeSlots(words)) {
      latest.set(slot.sequence, slot);
    }
  }
  return { latest, newest };
}

function sequencesUpTo(last) {
  return Array.from({ length: Math.max(last, 0) }, (_, index) => FIRST_SEQUENCE + index);
}

/** The entries that can be trusted (an unbroken run from the first one) and what was lost. */
export function rebuildPointLog(values, logSize) {
  const { latest, newest } = collectSlots(values);
  const expected = logSize ?? newest;
  const wanted = sequencesUpTo(expected);
  const missing = wanted.filter((sequence) => !latest.has(sequence));
  const firstGap = missing.length > 0 ? missing[0] : expected + 1;
  const slots = sequencesUpTo(firstGap - 1).map((sequence) => latest.get(sequence));
  return Object.freeze({ slots, expected, recovered: wanted.length - missing.length, missing });
}
