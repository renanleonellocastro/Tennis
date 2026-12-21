// Heart rate and positions on the court (from the GPS) are health and location data: they are stored only with the
// separate consent of the athlete. Without it a snapshot keeps the match and loses every trace of both.
import { clearBits, ENTRY_HEART_RATE, readBits } from '../../../viewer/js/export/layout.js';

function hasPointHeartRates(snapshot) {
  return (snapshot.entries ?? []).some((word) => readBits(ENTRY_HEART_RATE, word) > 0);
}

export function hasHealthData(snapshot) {
  const hasTrack = (snapshot.track ?? []).length > 0;
  return snapshot.hr.length > 0 || snapshot.heart !== null || hasTrack || hasPointHeartRates(snapshot);
}

/** The same snapshot without the heart rate series, totals and point values, and without the court track. */
export function withoutHealthData(snapshot) {
  const stripped = { ...snapshot, hr: [], heart: null, track: null };
  if (snapshot.entries === undefined) {
    return stripped;
  }
  return { ...stripped, entries: snapshot.entries.map((word) => clearBits(ENTRY_HEART_RATE, word)) };
}
