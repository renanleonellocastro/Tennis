// The SQLite stores, on a private in memory database each.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { backupDatabase, inTransaction, openDatabase } from '../../src/adapters/persistence/database.js';
import { LoginTokenStore } from '../../src/adapters/persistence/login_token_store.js';
import { MatchStore } from '../../src/adapters/persistence/match_store.js';
import { MIGRATIONS } from '../../src/adapters/persistence/migrations.js';
import { SessionStore } from '../../src/adapters/persistence/session_store.js';
import { UserStore } from '../../src/adapters/persistence/user_store.js';

const NOW = '2026-12-21T12:00:00.000Z';
const LATER = '2026-12-21T13:00:00.000Z';
const EMPTY_FILTER = { from: '', to: '', kind: '', result: '', opponent: '' };

function fresh() {
  const database = openDatabase(':memory:');
  const users = new UserStore(database);
  return { database, users, matches: new MatchStore(database), user: users.create('ana@example.com', NOW) };
}

function record(userId, overrides = {}) {
  const base = { userId, source: 'upload', sourceRef: 'ref', kind: 'match', playedAt: '2026-12-01T10:00:00+00:00', opponent: 'Bia', result: 'won' };
  return { ...base, snapshot: { v: 1 }, summary: { score: '6-0' }, hasHealthData: true, createdAt: NOW, ...overrides };
}

test('a new database gets every migration once, and opening it again changes nothing', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'tennis-stats-'));
  const path = join(folder, 'db.sqlite');
  openDatabase(path).close();
  const again = openDatabase(path);
  assert.equal(again.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
  backupDatabase(again, join(folder, 'copy.sqlite'));
  again.close();
  assert.equal(new UserStore(openDatabase(join(folder, 'copy.sqlite'))).findByEmail('x'), null);
  await rm(folder, { recursive: true });
});

test('a transaction that fails writes nothing', () => {
  const { database, users } = fresh();
  assert.throws(() => inTransaction(database, () => {
    users.create('bia@example.com', NOW);
    throw new Error('stop');
  }), /stop/);
  assert.equal(users.findByEmail('bia@example.com'), null);
  assert.equal(inTransaction(database, () => 7), 7);
});

test('a user is created, found, renamed, accepts the terms, consents and is deleted', () => {
  const { users, user } = fresh();
  assert.deepEqual({ ...user }, { id: user.id, email: 'ana@example.com', displayName: '', createdAt: NOW, termsVersion: null, termsAcceptedAt: null, healthConsentAt: null });
  users.rename(user.id, 'Ana');
  users.acceptTerms(user.id, 'v1', NOW);
  users.setHealthConsent(user.id, LATER);
  assert.deepEqual([users.findById(user.id).displayName, users.findById(user.id).termsVersion, users.findById(user.id).healthConsentAt], ['Ana', 'v1', LATER]);
  users.delete(user.id);
  assert.equal(users.findById(user.id), null);
});

test('a login token is used up once and only before it expires', () => {
  const tokens = new LoginTokenStore(openDatabase(':memory:'));
  tokens.save('hash-a', 'ana@example.com', LATER);
  assert.equal(tokens.take('hash-a', NOW), 'ana@example.com');
  assert.equal(tokens.take('hash-a', NOW), null);
  tokens.save('hash-b', 'ana@example.com', NOW);
  assert.equal(tokens.take('hash-b', LATER), null);
});

test('expired login tokens and the tokens of an email are deleted', () => {
  const tokens = new LoginTokenStore(openDatabase(':memory:'));
  tokens.save('old', 'ana@example.com', NOW);
  tokens.save('new', 'ana@example.com', LATER);
  tokens.save('bia', 'bia@example.com', LATER);
  tokens.deleteExpired(NOW);
  tokens.deleteForEmail('ana@example.com');
  assert.equal(tokens.take('new', NOW), null);
  assert.equal(tokens.take('bia', NOW), 'bia@example.com');
});

test('a session names its user until it expires or is deleted', () => {
  const { database, user } = fresh();
  const sessions = new SessionStore(database);
  sessions.save('live', user.id, LATER);
  sessions.save('old', user.id, NOW);
  assert.equal(sessions.userIdOf('live', NOW), user.id);
  assert.equal(sessions.userIdOf('old', NOW), null);
  sessions.deleteExpired(NOW);
  sessions.delete('live');
  assert.equal(sessions.userIdOf('live', NOW), null);
});

test('a match is added once per start time, and found only by its owner', () => {
  const { users, matches, user } = fresh();
  const other = users.create('bia@example.com', NOW);
  const id = matches.add(record(user.id));
  assert.equal(matches.add(record(user.id)), null);
  assert.equal(matches.idAt(user.id, 'match', '2026-12-01T10:00:00+00:00'), id);
  assert.equal(matches.idAt(user.id, 'practice', 'x'), null);
  assert.equal(matches.find(other.id, id), null);
  assert.deepEqual(matches.find(user.id, id).snapshot, { v: 1 });
  assert.equal(matches.delete(other.id, id), false);
  assert.equal(matches.delete(user.id, id), true);
});

test('the list is filtered by date, kind, result and opponent, newest first', () => {
  const { matches, user } = fresh();
  matches.add(record(user.id));
  matches.add(record(user.id, { playedAt: '2026-12-05T10:00:00+00:00', opponent: '50%_Carla', result: 'lost' }));
  matches.add(record(user.id, { playedAt: '2026-12-09T10:00:00+00:00', kind: 'practice', opponent: '', result: 'practice' }));
  const ids = (filter) => matches.list(user.id, { ...EMPTY_FILTER, ...filter }).map((entry) => entry.playedAt.slice(8, 10));
  assert.deepEqual(ids({}), ['09', '05', '01']);
  assert.deepEqual(ids({ from: '2026-12-05', to: '2026-12-05' }), ['05']);
  assert.deepEqual(ids({ kind: 'practice' }), ['09']);
  assert.deepEqual(ids({ result: 'won' }), ['01']);
  assert.deepEqual(ids({ opponent: '%_c' }), ['05']);
  assert.deepEqual(ids({ opponent: 'bi' }), ['01']);
  assert.deepEqual(matches.opponents(user.id), ['50%_Carla', 'Bia']);
});

test('many, all, health data, renaming and new content stay with the owner', () => {
  const { users, matches, user } = fresh();
  const first = matches.add(record(user.id));
  const second = matches.add(record(user.id, { playedAt: '2026-11-01T10:00:00+00:00', hasHealthData: false }));
  const other = users.create('bia@example.com', NOW);
  assert.deepEqual(matches.many(user.id, [first, second]).map((match) => match.id), [second, first]);
  assert.deepEqual(matches.many(other.id, [first]), []);
  assert.equal(matches.all(user.id).length, 2);
  assert.deepEqual(matches.withHealthData(user.id).map((match) => match.id), [first]);
  matches.replaceContent(user.id, first, { snapshot: { v: 2 }, summary: { score: '' }, hasHealthData: false });
  matches.rename(user.id, first, 'Carla');
  assert.deepEqual([matches.find(user.id, first).snapshot, matches.find(user.id, first).opponent], [{ v: 2 }, 'Carla']);
  assert.deepEqual(matches.withHealthData(user.id), []);
});

test('deleting a user deletes the matches and sessions too', () => {
  const { database, users, matches, user } = fresh();
  matches.add(record(user.id));
  new SessionStore(database).save('s', user.id, LATER);
  users.delete(user.id);
  assert.equal(database.prepare('SELECT count(*) AS n FROM matches').get().n, 0);
  assert.equal(database.prepare('SELECT count(*) AS n FROM sessions').get().n, 0);
});
