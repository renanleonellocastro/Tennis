// The people with an account: email and display name, and when they accepted the terms and the health data consent.
const COLUMNS = Object.freeze({
  id: 'id',
  email: 'email',
  displayName: 'display_name',
  createdAt: 'created_at',
  termsVersion: 'terms_version',
  termsAcceptedAt: 'terms_accepted_at',
  healthConsentAt: 'health_consent_at',
});

function userOf(row) {
  if (row === undefined) {
    return null;
  }
  return Object.freeze(Object.fromEntries(Object.entries(COLUMNS).map(([key, column]) => [key, row[column]])));
}

export class UserStore {
  constructor(database) {
    this.database = database;
  }

  findById(id) {
    return userOf(this.database.prepare('SELECT * FROM users WHERE id = ?').get(id));
  }

  findByEmail(email) {
    return userOf(this.database.prepare('SELECT * FROM users WHERE email = ?').get(email));
  }

  create(email, createdAt) {
    const insert = 'INSERT INTO users (email, created_at) VALUES (?, ?) RETURNING *';
    return userOf(this.database.prepare(insert).get(email, createdAt));
  }

  rename(id, displayName) {
    this.database.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName, id);
  }

  acceptTerms(id, version, acceptedAt) {
    this.database.prepare('UPDATE users SET terms_version = ?, terms_accepted_at = ? WHERE id = ?').run(version, acceptedAt, id);
  }

  /** The moment the person consented to keep heart rate and GPS, or null when withdrawn. */
  setHealthConsent(id, consentedAt) {
    this.database.prepare('UPDATE users SET health_consent_at = ? WHERE id = ?').run(consentedAt, id);
  }

  /** Deletes the person; matches and sessions go with them (ON DELETE CASCADE). */
  delete(id) {
    this.database.prepare('DELETE FROM users WHERE id = ?').run(id);
  }
}
