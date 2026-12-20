// The snapshot of a report: the few numbers the page needs, small enough to travel inside a share link.
// It holds the packed point log entries (the report replays them), the activity totals, the heart rate series and
// the court positions in meters relative to the court, never GPS coordinates. A link made before the side of a ball
// out was kept has no `outs`: its balls out read as unknown.
import { positionedRecords } from '../export/document.js';
import { entryTimes } from '../export/entry_times.js';
import { FIELD } from '../export/layout.js';

export const SNAPSHOT_VERSION = 1;
const DECIMETERS = 10;

function originOf(records) {
  return records.find((record) => record.native.timestamp !== undefined)?.native.timestamp ?? 0;
}

function since(origin, time) {
  return time === undefined || time === null ? null : Math.round(time - origin);
}

function heartSeries(records, origin) {
  const timed = records.filter((record) => record.native.heart_rate !== undefined);
  return timed.map((record) => [since(origin, record.native.timestamp) ?? 0, record.native.heart_rate]);
}

/** Whole decimeters; a tiny negative value rounds to 0, never to the -0 that JSON cannot carry. */
function decimeters(meters) {
  return Math.round(meters * DECIMETERS) || 0;
}

function courtTrack(records, fit, origin) {
  if (fit === null) {
    return null;
  }
  const times = positionedRecords(records).map((record) => since(origin, record.native.timestamp) ?? 0);
  return fit.points.map(([across, along], index) => [times[index], decimeters(across), decimeters(along)]);
}

function activityTotals(document) {
  const { elapsed_seconds, timer_seconds, calories, steps, distance_m, heart_rate } = document.activity;
  const heart = heart_rate === null ? null : [heart_rate.average, heart_rate.max, heart_rate.min];
  return { start: document.activity.start_time, totals: [elapsed_seconds, timer_seconds, calories, steps, distance_m], heart };
}

/** Wall clock seconds since the first record for each replayed entry; the match clock when no record dates it. */
function entrySeconds(rows, records, origin) {
  const times = entryTimes(records);
  return rows.map((row) => since(origin, times.get(row.slot.sequence)) ?? row.slot.entry.time);
}

function matchPart(result, origin) {
  const { activity, match, document } = result;
  const { point_log: log } = document;
  return {
    setup: activity.session.developer[FIELD.matchSetup],
    entries: match.replay.rows.map((row) => row.slot.word),
    outs: match.replay.rows.map((row) => row.slot.outSide),
    times: entrySeconds(match.replay.rows, activity.records, origin),
    sets: document.match.sets.map((set) => [set.steps, set.distance_m]),
    log: [log.entries_expected, log.entries_recovered, log.missing_sequences.length],
  };
}

function practicePart(result) {
  const blocks = result.document.practice.blocks;
  return { blocks: blocks.map((block) => [block.hits, block.misses, block.duration_seconds, block.steps, block.distance_m]) };
}

const KIND_PARTS = { match: matchPart, practice: practicePart };

/** The snapshot of what exportFiles read; null for an activity of another app, which has no report. */
export function makeSnapshot(result) {
  const isOtherApp = result.kind === 'match' && result.match === null;
  if (isOtherApp) {
    return null;
  }
  const origin = originOf(result.activity.records);
  const common = { v: SNAPSHOT_VERSION, kind: result.kind, ...activityTotals(result.document) };
  const series = { hr: heartSeries(result.activity.records, origin), track: courtTrack(result.activity.records, result.fit, origin) };
  return { ...common, ...KIND_PARTS[result.kind](result, origin), ...series };
}

