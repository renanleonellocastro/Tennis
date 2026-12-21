// Starts the service with the real world: the environment, the database file, the clock, email and the network.
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createMailer } from './adapters/mail/mailer_factory.js';
import { WorkerSnapshotReader } from './adapters/fit/worker_snapshot_reader.js';
import { openDatabase } from './adapters/persistence/database.js';
import { SystemClock } from './adapters/system_clock.js';
import { createApp } from './app.js';
import { loadConfig } from './config/config.js';

const config = loadConfig(process.env);
const clock = new SystemClock();
const log = (message) => console.log(message);
mkdirSync(dirname(config.databasePath), { recursive: true });
const database = openDatabase(config.databasePath);
const mailer = createMailer(config.mail, { log, clock, fetch: globalThis.fetch });
const app = createApp({ config, database, clock, mailer, reader: new WorkerSnapshotReader(), log });
const server = createServer(app.listener());
server.listen(config.port, config.host, () => log(`Tennis Stats on ${config.baseUrl} (listening on ${config.host}:${config.port})`));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => server.close(() => database.close()));
}
