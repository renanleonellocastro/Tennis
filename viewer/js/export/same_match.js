// Refuses to join activity files that are not parts of one match (mirrors tools/tennis_export/same_match.py).
// The watch writes no match identifier, so the files are compared by what they do carry: the match setup, when
// each one was recorded, and the point log, which a resumed match goes on writing where the file before stopped.
import { ExportError } from './export_error.js';
import { FIELD, SETUP_KIND, SETUP_SURFACE, clearBits, decodeSlots, sameSlot } from './layout.js';
import { pointLogValues } from './match_reader.js';
import { collectSlots } from './point_log.js';
import { endOf, startOf } from './source_files.js';

function setupOf(source) {
  const setup = source.activity.session.developer[FIELD.matchSetup];
  if (setup === undefined) {
    throw new ExportError('notMatch', { file: source.name });
  }
  return setup;
}

/** The setup without the tags: they are chosen on save, so a part saved when the app closed has none. */
function rulesOf(setup) {
  return clearBits(SETUP_KIND, clearBits(SETUP_SURFACE, setup));
}

function requireSameSetup(earlier, later) {
  if (rulesOf(setupOf(earlier)) !== rulesOf(setupOf(later))) {
    throw new ExportError('settings', { earlier: earlier.name, later: later.name });
  }
}

function requireOneAfterTheOther(earlier, later) {
  if (!(startOf(earlier) < startOf(later)) || startOf(later) < endOf(earlier)) {
    throw new ExportError('overlap', { earlier: earlier.name, later: later.name });
  }
}

/** The first record of a resumed file repeats at least one entry the files before it already had. */
function continues(known, values) {
  if (known.size === 0 || values.length === 0) {
    return true;
  }
  return decodeSlots(values[0]).some((slot) => known.has(slot.sequence) && sameSlot(known.get(slot.sequence), slot));
}

function requireOnePointLog(sources) {
  const earlierValues = [];
  for (const source of sources) {
    const values = pointLogValues(source.activity);
    if (!continues(collectSlots(earlierValues).latest, values)) {
      throw new ExportError('logBreak', { file: source.name });
    }
    earlierValues.push(...values);
  }
}

/** The sources are in recording order; one file alone has nothing to be compared with. */
export function requireSameMatch(sources) {
  if (sources.length < 2) {
    return;
  }
  sources.forEach(setupOf);
  for (let index = 1; index < sources.length; index += 1) {
    requireSameSetup(sources[index - 1], sources[index]);
    requireOneAfterTheOther(sources[index - 1], sources[index]);
  }
  requireOnePointLog(sources);
}
