// The saved matches. Every query names the owner, so one person can never read or change the match of another.
const LIST_COLUMNS = 'id, source, kind, played_at, opponent, result, has_health_data, summary';
const FULL_COLUMNS = `${LIST_COLUMNS}, snapshot`;
const FILTER_CLAUSES = Object.freeze({
  from: 'substr(played_at, 1, 10) >= :from',
  to: 'substr(played_at, 1, 10) <= :to',
  kind: 'kind = :kind',
  result: 'result = :result',
  opponent: "opponent LIKE :opponent ESCAPE '!'",
});

function entryOf(row) {
  return {
    id: row.id,
    source: row.source,
    kind: row.kind,
    playedAt: row.played_at,
    opponent: row.opponent,
    result: row.result,
    hasHealthData: row.has_health_data === 1,
    summary: JSON.parse(row.summary),
  };
}

function matchOf(row) {
  return row === undefined ? null : { ...entryOf(row), snapshot: JSON.parse(row.snapshot) };
}

function likePattern(text) {
  return `%${text.replace(/[!%_]/g, (character) => `!${character}`)}%`;
}

function filterParts(filter) {
  const used = Object.keys(FILTER_CLAUSES).filter((name) => filter[name]);
  const params = Object.fromEntries(used.map((name) => [name, filter[name]]));
  if (params.opponent !== undefined) {
    params.opponent = likePattern(params.opponent);
  }
  return { clauses: used.map((name) => ` AND ${FILTER_CLAUSES[name]}`).join(''), params };
}

function contentParams(content) {
  return [JSON.stringify(content.snapshot), JSON.stringify(content.summary), content.hasHealthData ? 1 : 0];
}

export class MatchStore {
  constructor(database) {
    this.database = database;
  }

  /** The id of the new match, or null when the owner already has the activity that started at that moment. */
  add(record) {
    const insert = `INSERT INTO matches (user_id, source, source_ref, kind, played_at, opponent, result, snapshot, summary,
      has_health_data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id`;
    const values = [record.userId, record.source, record.sourceRef, record.kind, record.playedAt, record.opponent, record.result];
    return this.database.prepare(insert).get(...values, ...contentParams(record), record.createdAt)?.id ?? null;
  }

  idAt(userId, kind, playedAt) {
    const select = 'SELECT id FROM matches WHERE user_id = ? AND kind = ? AND played_at = ?';
    return this.database.prepare(select).get(userId, kind, playedAt)?.id ?? null;
  }

  find(userId, id) {
    return matchOf(this.database.prepare(`SELECT ${FULL_COLUMNS} FROM matches WHERE user_id = ? AND id = ?`).get(userId, id));
  }

  /** The list of the history page, newest first, without the snapshots. */
  list(userId, filter) {
    const { clauses, params } = filterParts(filter);
    const select = `SELECT ${LIST_COLUMNS} FROM matches WHERE user_id = :userId${clauses} ORDER BY played_at DESC`;
    return this.database.prepare(select).all({ ...params, userId }).map(entryOf);
  }

  /** The matches of these ids that belong to the owner, oldest first. */
  many(userId, ids) {
    const marks = ids.map(() => '?').join(', ');
    const select = `SELECT ${FULL_COLUMNS} FROM matches WHERE user_id = ? AND id IN (${marks}) ORDER BY played_at`;
    return this.database.prepare(select).all(userId, ...ids).map(matchOf);
  }

  all(userId) {
    return this.database.prepare(`SELECT ${FULL_COLUMNS} FROM matches WHERE user_id = ? ORDER BY played_at`).all(userId).map(matchOf);
  }

  withHealthData(userId) {
    const select = `SELECT ${FULL_COLUMNS} FROM matches WHERE user_id = ? AND has_health_data = 1`;
    return this.database.prepare(select).all(userId).map(matchOf);
  }

  replaceContent(userId, id, content) {
    const update = 'UPDATE matches SET snapshot = ?, summary = ?, has_health_data = ? WHERE user_id = ? AND id = ?';
    this.database.prepare(update).run(...contentParams(content), userId, id);
  }

  rename(userId, id, opponent) {
    this.database.prepare('UPDATE matches SET opponent = ? WHERE user_id = ? AND id = ?').run(opponent, userId, id);
  }

  /** True when the owner had the match and it is gone. */
  delete(userId, id) {
    return this.database.prepare('DELETE FROM matches WHERE user_id = ? AND id = ?').run(userId, id).changes > 0;
  }

  opponents(userId) {
    const select = "SELECT DISTINCT opponent FROM matches WHERE user_id = ? AND opponent <> '' ORDER BY opponent";
    return this.database.prepare(select).all(userId).map((row) => row.opponent);
  }
}
