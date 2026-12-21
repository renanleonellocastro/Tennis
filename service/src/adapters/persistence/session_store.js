// Signed in browsers. Only the hash of a session token is kept, so a copy of the database signs nobody in.
export class SessionStore {
  constructor(database) {
    this.database = database;
  }

  save(tokenHash, userId, expiresAt) {
    this.database.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt);
  }

  /** The person of a session still valid at `now`, or null. */
  userIdOf(tokenHash, now) {
    const row = this.database.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?').get(tokenHash, now);
    return row?.user_id ?? null;
  }

  delete(tokenHash) {
    this.database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }

  deleteExpired(now) {
    this.database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  }
}
