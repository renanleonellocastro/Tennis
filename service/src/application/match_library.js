// The saved matches of a person: importing activity files, the history, one match, comparisons and removal.
// Importing goes through `reader`, so the Garmin importer of phase 2 can hand over files it fetched the same way.
import { isoOf } from '../domain/clock_time.js';
import { hasHealthData, withoutHealthData } from '../domain/health_data.js';
import { summarize } from '../domain/match_summary.js';
import { hasHealthConsent } from '../domain/terms.js';

export const SOURCES = Object.freeze({ upload: 'upload' });

function contentOf(snapshot) {
  return { snapshot, summary: summarize(snapshot), hasHealthData: hasHealthData(snapshot) };
}

export class MatchLibrary {
  /** deps: { matches (MatchStore), reader ({ read(files) }), clock } */
  constructor(deps) {
    this.deps = deps;
  }

  /** { saved, duplicates, failures }: ids saved, ids already saved before, and { file, code, details } per failure. */
  async importFiles(user, files, opponent, source = SOURCES.upload) {
    const outcome = { saved: [], duplicates: [], failures: [] };
    for (const read of await this.readActivities(files)) {
      this.record(outcome, read, () => this.save(user, read.snapshot, opponent, source));
    }
    return outcome;
  }

  record(outcome, read, save) {
    if (read.error) {
      outcome.failures.push({ file: read.file, code: read.error.code, details: read.error.details });
      return;
    }
    const { savedId, duplicateId } = save();
    (savedId === undefined ? outcome.duplicates : outcome.saved).push(savedId ?? duplicateId);
  }

  /** All files as the parts of one match first; when they are not, each file is read as an activity of its own. */
  async readActivities(files) {
    try {
      return [{ snapshot: await this.deps.reader.read(files) }];
    } catch (error) {
      return files.length > 1 ? this.readEach(files) : [{ file: files[0].name, error }];
    }
  }

  /** One at a time, so a pile of files never starts a pile of parsing workers at once. */
  async readEach(files) {
    const reads = [];
    for (const file of files) {
      reads.push(...(await this.readActivities([file])));
    }
    return reads;
  }

  save(user, snapshot, opponent, source) {
    const kept = hasHealthConsent(user) ? snapshot : withoutHealthData(snapshot);
    const record = this.recordOf(user, kept, opponent, source);
    const savedId = this.deps.matches.add(record);
    return savedId === null ? { duplicateId: this.deps.matches.idAt(user.id, record.kind, record.playedAt) } : { savedId };
  }

  /** A practice has no opponent. The source reference of an upload is the start of the activity. */
  recordOf(user, snapshot, opponent, source) {
    const content = contentOf(snapshot);
    const now = isoOf(this.deps.clock.now());
    const playedAt = snapshot.start ?? now;
    const identity = { userId: user.id, source, sourceRef: playedAt, kind: snapshot.kind, playedAt, createdAt: now };
    return { ...content, ...identity, opponent: snapshot.kind === 'match' ? opponent : '', result: content.summary.result };
  }

  history(user, filter) {
    return this.deps.matches.list(user.id, filter);
  }

  match(user, id) {
    return this.deps.matches.find(user.id, id);
  }

  compare(user, ids) {
    return this.deps.matches.many(user.id, ids);
  }

  rename(user, id, opponent) {
    this.deps.matches.rename(user.id, id, opponent);
  }

  remove(user, id) {
    return this.deps.matches.delete(user.id, id);
  }

  opponents(user) {
    return this.deps.matches.opponents(user.id);
  }

  everything(user) {
    return this.deps.matches.all(user.id);
  }

  /** After the health consent is withdrawn: every saved match loses its heart rate and GPS. */
  stripHealthData(user) {
    for (const match of this.deps.matches.withHealthData(user.id)) {
      this.deps.matches.replaceContent(user.id, match.id, contentOf(withoutHealthData(match.snapshot)));
    }
  }
}
