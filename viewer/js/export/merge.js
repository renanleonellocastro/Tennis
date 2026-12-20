// Joins the activity files of one match, given in recording order, into a single activity
// (mirrors tools/tennis_export/merge.py). The session of the last file speaks for the whole match; what each
// file counted on its own is added up.
import { makeActivity } from '../fit/activity.js';
import { FIELD } from './layout.js';

const START_TIME = 'start_time';
const ADDED_NATIVE = ['total_elapsed_time', 'total_timer_time', 'total_calories', 'total_distance'];
const ADDED_DEVELOPER = [FIELD.steps, FIELD.distance];

function total(values) {
  return values.includes(undefined) ? null : values.reduce((sum, value) => sum + value, 0);
}

/** A value no part has stays absent; one that only some parts have is unknown, never a partial sum. */
function totals(parts, names) {
  const counted = names.map((name) => [name, parts.map((part) => part[name])]);
  const present = counted.filter(([, values]) => values.some((value) => value !== undefined));
  return Object.fromEntries(present.map(([name, values]) => [name, total(values)]));
}

function mergedSession(sessions) {
  const first = sessions[0];
  const last = sessions.at(-1);
  const start = { [START_TIME]: first.native[START_TIME] };
  const native = { ...last.native, ...start, ...totals(sessions.map((session) => session.native), ADDED_NATIVE) };
  const developer = { ...last.developer, ...totals(sessions.map((session) => session.developer), ADDED_DEVELOPER) };
  return { native, developer };
}

export function mergeActivities(activities) {
  if (activities.length === 1) {
    return activities[0];
  }
  const records = activities.flatMap((activity) => activity.records);
  const laps = activities.flatMap((activity) => activity.laps);
  return makeActivity(records, laps, [mergedSession(activities.map((activity) => activity.session))]);
}
