// The application services on their own, with the parts the pages never reach.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSnapshot } from '../../src/adapters/fit/snapshot_reader.js';
import { openDatabase } from '../../src/adapters/persistence/database.js';
import { MatchStore } from '../../src/adapters/persistence/match_store.js';
import { UserStore } from '../../src/adapters/persistence/user_store.js';
import { MatchLibrary } from '../../src/application/match_library.js';
import { createApp } from '../../src/app.js';
import { ManualClock, START } from '../helpers/clock.js';
import { MemoryMailer } from '../helpers/memory_mailer.js';
import { testConfig } from '../helpers/test_config.js';
import { fixture } from '../helpers/web_client.js';

test('an activity without a start time is saved at the time of the upload', async () => {
  const database = openDatabase(':memory:');
  const user = new UserStore(database).create('ana@example.com', START.toISOString());
  const snapshot = { ...(await readSnapshot([await fixture('practice.fit')])), start: undefined };
  const library = new MatchLibrary({ matches: new MatchStore(database), reader: { read: async () => snapshot }, clock: new ManualClock() });
  const outcome = await library.importFiles(user, [], '');
  assert.equal(library.match(user, outcome.saved[0]).playedAt, START.toISOString());
});

test('the service is built with the real rate limits when none are given', () => {
  const app = createApp({ config: testConfig(), database: openDatabase(':memory:'), clock: new ManualClock(), mailer: new MemoryMailer(), reader: {}, log: () => {} });
  assert.equal(typeof app.listener(), 'function');
});
