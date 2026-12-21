// The schema, one step per version (PRAGMA user_version counts the steps applied). Steps are only ever added.
// A match keeps where it came from (`source`, `source_ref`): today every match is an upload; the Garmin importer of
// phase 2 adds its own source and reference without a change to this table.
export const MIGRATIONS = Object.freeze([
  `CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    terms_version TEXT,
    terms_accepted_at TEXT,
    health_consent_at TEXT
  );
  CREATE TABLE login_tokens (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE matches (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    source_ref TEXT NOT NULL,
    kind TEXT NOT NULL,
    played_at TEXT NOT NULL,
    opponent TEXT NOT NULL DEFAULT '',
    result TEXT NOT NULL,
    has_health_data INTEGER NOT NULL,
    snapshot TEXT NOT NULL,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (user_id, kind, played_at)
  );
  CREATE INDEX matches_by_user_and_date ON matches (user_id, played_at);
  CREATE INDEX sessions_by_user ON sessions (user_id);`,
]);
