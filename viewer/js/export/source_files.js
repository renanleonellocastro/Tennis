// The activity files the player gave, read and put in the order they were recorded
// (mirrors tools/tennis_export/source_files.py).
import { readActivity } from '../fit/activity.js';
import { ExportError } from './export_error.js';

const START_TIME = 'start_time';
const ELAPSED_TIME = 'total_elapsed_time';

function readSource(file) {
  try {
    return { name: file.name, activity: readActivity(file.bytes) };
  } catch (error) {
    throw new ExportError('unreadable', { file: file.name, reason: error.message });
  }
}

export function startOf(source) {
  const start = source.activity.session.native[START_TIME];
  if (start === undefined) {
    throw new ExportError('noStart', { file: source.name });
  }
  return start;
}

/** The start plus the time the file says it lasted; a file that does not say counts as lasting no time. */
export function endOf(source) {
  return startOf(source) + (source.activity.session.native[ELAPSED_TIME] || 0);
}

/** One file is taken as it is; several are ordered by when they started, not by the order they were given. */
export function readSources(files) {
  const sources = files.map(readSource);
  if (sources.length > 1) {
    sources.forEach(startOf);
    sources.sort((first, second) => startOf(first) - startOf(second));
  }
  return sources;
}

const ISO_SECONDS = 19;

/** ISO 8601 in UTC as Python writes it, 2026-11-17T10:00:00+00:00; a FIT time is a whole second. */
export function isoText(epochSeconds) {
  return `${new Date(epochSeconds * 1000).toISOString().slice(0, ISO_SECONDS)}+00:00`;
}

function sourceDocument(source) {
  const start = source.activity.session.native[START_TIME];
  return {
    file: source.name,
    start_time: start === undefined ? null : isoText(start),
    elapsed_seconds: source.activity.session.native[ELAPSED_TIME] ?? null,
  };
}

export function sourceDocuments(sources) {
  return sources.map(sourceDocument);
}
