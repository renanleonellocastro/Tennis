// The converter of tools/tennis_export/cli.py, in memory: files in, documents out, nothing written anywhere.
import { buildMatchDocument, buildPracticeDocument, gpsTrack } from './document.js';
import { heatMap } from './heat_map.js';
import { readMatch } from './match_reader.js';
import { mergeActivities } from './merge.js';
import { readPractice } from './practice.js';
import { requireSameMatch } from './same_match.js';
import { readSources } from './source_files.js';

/**
 * Reads every file of one match, or one practice, given as { name, bytes }. A file with a match setup is a
 * match; without one, block counters on the laps make it a practice; anything else is an activity of another app.
 */
export function exportFiles(files) {
  const sources = readSources(files);
  requireSameMatch(sources);
  const activity = mergeActivities(sources.map((source) => source.activity));
  const match = readMatch(activity);
  const blocks = match ? null : readPractice(activity);
  const fitted = heatMap(gpsTrack(activity.records));
  const heatMapDocument = fitted?.document ?? null;
  const document = blocks === null
    ? buildMatchDocument(sources, activity, match, heatMapDocument)
    : buildPracticeDocument(sources, activity, blocks, heatMapDocument);
  return { kind: blocks === null ? 'match' : 'practice', sources, activity, match, blocks, fit: fitted?.fit ?? null, document };
}
