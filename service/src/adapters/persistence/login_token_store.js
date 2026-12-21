// The one time sign in links sent by email. Only the hash of a token is kept, so the table opens no account.
export class LoginTokenStore {
  constructor(database) {
    this.database = database;
  }

  save(tokenHash, email, expiresAt) {
    this.database.prepare('INSERT INTO login_tokens (token_hash, email, expires_at) VALUES (?, ?, ?)').run(tokenHash, email, expiresAt);
  }

  /** The email of a token still valid at `now`; the token is used up either way. */
  take(tokenHash, now) {
    const row = this.database.prepare('DELETE FROM login_tokens WHERE token_hash = ? RETURNING email, expires_at').get(tokenHash);
    return row !== undefined && row.expires_at > now ? row.email : null;
  }

  deleteExpired(now) {
    this.database.prepare('DELETE FROM login_tokens WHERE expires_at <= ?').run(now);
  }

  deleteForEmail(email) {
    this.database.prepare('DELETE FROM login_tokens WHERE email = ?').run(email);
  }
}
