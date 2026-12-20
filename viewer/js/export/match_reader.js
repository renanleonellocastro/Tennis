// Finds the Tennis match inside an activity: its setup, its point log and the replay of that log
// (mirrors tools/tennis_export/match_reader.py).
import { ExportError } from './export_error.js';
import { FIELD, FORMAT_VERSION, decodeSetup, writtenPointLog } from './layout.js';
import { rebuildPointLog } from './point_log.js';
import { replay } from './replay.js';
import { FORMATS, matchConfig } from './rules.js';

/** Null for an activity the Tennis app did not record (it carries no match setup). */
export function readMatch(activity) {
  const word = activity.session.developer[FIELD.matchSetup];
  if (word === undefined) {
    return null;
  }
  const setup = decodeSetup(word);
  const log = rebuildPointLog(pointLogValues(activity), activity.session.developer[FIELD.logSize]);
  return Object.freeze({ setup, log, replay: replay(configOf(setup), log.slots) });
}

export function pointLogValues(activity) {
  return activity.records.map((record) => writtenPointLog(record.developer)).filter((words) => words !== null);
}

export function configOf(setup) {
  if (setup.version !== FORMAT_VERSION) {
    throw new ExportError('version', { version: setup.version });
  }
  if (setup.matchFormat >= FORMATS.length) {
    throw new ExportError('format', { code: setup.matchFormat });
  }
  return matchConfig(FORMATS[setup.matchFormat], setup.isNoAdvantage, setup.firstServer);
}
