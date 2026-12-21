// A whole service on a free port with a private in memory database, a memory mailer and a manual clock.
import { once } from 'node:events';
import { createServer } from 'node:http';
import { openDatabase } from '../../src/adapters/persistence/database.js';
import { readSnapshot } from '../../src/adapters/fit/snapshot_reader.js';
import { createApp, rateLimits } from '../../src/app.js';
import { loadConfig } from '../../src/config/config.js';
import { ManualClock } from './clock.js';
import { MemoryMailer } from './memory_mailer.js';
import { TEST_SECRET } from './test_config.js';

const directReader = { read: readSnapshot };

/** Limits so high that only the tests of the limits themselves (which pass the real ones) ever reach them. */
function roomyLimits(clock) {
  const limits = rateLimits(clock);
  Object.values(limits).forEach((limiter) => {
    limiter.limit = 100000;
  });
  return limits;
}

/** env adds settings; edges replaces parts such as the reader or the limits. */
export async function startApp({ env = {}, edges = {} } = {}) {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const config = loadConfig({ TENNIS_STATS_SECRET: TEST_SECRET, TENNIS_STATS_BASE_URL: baseUrl, ...env });
  const parts = { config, database: openDatabase(':memory:'), clock: new ManualClock(), mailer: new MemoryMailer(), reader: directReader, logs: [] };
  const app = createApp({ ...parts, limits: roomyLimits(parts.clock), log: (message) => parts.logs.push(message), ...edges });
  server.on('request', app.listener());
  return { ...parts, ...edges, baseUrl, close: () => new Promise((resolve) => server.close(resolve)) };
}
