// Activities built in memory, as the FIT decoder would give them, for the tests of the export.
import { makeActivity } from '../../js/fit/activity.js';
import { FIELD } from '../../js/export/layout.js';
import { packSetup, recordValues } from './match_script.js';

export const MATCH_SECONDS = 100;

/** One message as the decoder gives it: native and developer fields by name. */
export function message(native = {}, developer = {}) {
  return { native, developer };
}

/** An activity of the given records and laps with one session. */
export function activityOf({ records = [], laps = [], session = message() } = {}) {
  return makeActivity(records, laps, [session]);
}

function pointLogRecords(script) {
  return recordValues(script).map((words) => message({}, { [FIELD.pointLog]: words }));
}

/** A file of its own match, starting at `start` and lasting a hundred seconds, as { name, activity }. */
export function matchSource(name, script, { start = 0, setup = packSetup() } = {}) {
  const session = message({ start_time: start, total_elapsed_time: MATCH_SECONDS }, { [FIELD.matchSetup]: setup });
  return { name, activity: activityOf({ records: pointLogRecords(script), session }) };
}

/** A file of another app: it starts at `start` and carries no match setup. */
export function otherAppSource(name, start = 0) {
  return { name, activity: activityOf({ session: message({ start_time: start }) }) };
}
