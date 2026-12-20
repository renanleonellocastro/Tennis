// Finds when each entry of the point log was marked, from the time of the records that carry it
// (mirrors tools/tennis_export/entry_times.py).
import { decodeSlots, newestSequence, sameSlot, writtenPointLog } from './layout.js';
import { forgetUndone } from './point_log.js';

/** An entry marked again under the number of an undone one differs from it, so its time starts over. */
function noteFirstSightings(sightings, slots, time) {
  for (const slot of slots) {
    const known = sightings.get(slot.sequence);
    if (!known || !sameSlot(known.slot, slot)) {
      sightings.set(slot.sequence, { slot, time });
    }
  }
}

/**
 * For each entry still in the log, the time (seconds since the Unix epoch) of the first record that carried it
 * as it is now: at or after the moment it was marked, late by at most the gap between two records.
 */
export function entryTimes(records) {
  const sightings = new Map();
  for (const record of records) {
    const words = writtenPointLog(record.developer);
    if (words !== null) {
      forgetUndone(sightings, newestSequence(words));
      noteFirstSightings(sightings, decodeSlots(words), record.native.timestamp ?? null);
    }
  }
  return new Map([...sightings].map(([sequence, sighting]) => [sequence, sighting.time]));
}
