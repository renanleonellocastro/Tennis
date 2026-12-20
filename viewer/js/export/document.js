// Builds match.json and practice.json: the activity, the match, how complete the point log is and the heat map
// (mirrors tools/tennis_export/document.py).
import { integrityDocument } from './integrity.js';
import { FIELD, FORMAT_VERSION } from './layout.js';
import { matchDocument } from './match_document.js';
import { practiceDocument } from './practice_document.js';
import { roundHalfEven } from './python_math.js';
import { lapsBySet } from './set_laps.js';
import { isoText, sourceDocuments } from './source_files.js';
import { watchSummaryDocument } from './watch_summary.js';

const HEART_RATE = 'heart_rate';
const LATITUDE = 'position_lat';
const LONGITUDE = 'position_long';
const NO_MATCH = { match: null, point_log: null, integrity: null, watch_summary: null };

function hasPosition(record) {
  return record.native[LATITUDE] !== undefined && record.native[LONGITUDE] !== undefined;
}

/** The records with a position, in recording order. */
export function positionedRecords(records) {
  return records.filter(hasPosition);
}

/** The positions of the activity in recording order, as FIT stores them (semicircles). */
export function gpsTrack(records) {
  return positionedRecords(records).map((record) => [record.native[LATITUDE], record.native[LONGITUDE]]);
}

function heartRateDocument(records) {
  const samples = records.map((record) => record.native[HEART_RATE]).filter((rate) => rate !== undefined);
  if (samples.length === 0) {
    return null;
  }
  const average = roundHalfEven(samples.reduce((sum, rate) => sum + rate, 0) / samples.length);
  return { average, max: Math.max(...samples), min: Math.min(...samples), samples: samples.length };
}

function nullable(value) {
  return value ?? null;
}

export function activityDocument(activity) {
  const { native, developer } = activity.session;
  return {
    start_time: native.start_time === undefined ? null : isoText(native.start_time),
    sport: nullable(native.sport),
    elapsed_seconds: nullable(native.total_elapsed_time),
    timer_seconds: nullable(native.total_timer_time),
    calories: nullable(native.total_calories),
    heart_rate: heartRateDocument(activity.records),
    steps: nullable(developer[FIELD.steps]),
    distance_m: nullable(developer[FIELD.distance] ?? native.total_distance),
    has_gps: activity.records.some(hasPosition),
  };
}

function pointLogDocument(match) {
  return {
    entries_expected: match.log.expected,
    entries_recovered: match.log.recovered,
    entries_replayed: match.replay.rows.length,
    missing_sequences: [...match.log.missing],
  };
}

export function matchSections(match, activity) {
  const setLaps = lapsBySet(match.replay.rows, activity.records, activity.laps);
  return {
    match: matchDocument(match, setLaps),
    point_log: pointLogDocument(match),
    integrity: integrityDocument(match, activity, setLaps),
    watch_summary: watchSummaryDocument(activity),
  };
}

function header(sources, activity) {
  return {
    format_version: FORMAT_VERSION,
    source: sources[0].name,
    source_files: sourceDocuments(sources),
    activity: activityDocument(activity),
  };
}

/** The sources are the files in recording order and the activity is what they hold together. */
export function buildMatchDocument(sources, activity, match, heatMap) {
  return { ...header(sources, activity), ...(match === null ? NO_MATCH : matchSections(match, activity)), heat_map: heatMap };
}

/** A practice has one file and no match; the blocks take the place of the match sections. */
export function buildPracticeDocument(sources, activity, blocks, heatMap) {
  return { ...header(sources, activity), practice: practiceDocument(blocks), heat_map: heatMap };
}
