// The SQLite database of the service: one file, foreign keys on, written ahead so reads never wait for a write.
import { DatabaseSync } from 'node:sqlite';
import { MIGRATIONS } from './migrations.js';

const PRAGMAS = 'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;';

/** Runs `work` inside one transaction: all of it is written, or none of it. */
export function inTransaction(database, work) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function migrate(database) {
  const applied = database.prepare('PRAGMA user_version').get().user_version;
  MIGRATIONS.slice(applied).forEach((step, index) => {
    inTransaction(database, () => {
      database.exec(step);
      database.exec(`PRAGMA user_version = ${applied + index + 1}`);
    });
  });
}

/** Opens (and creates or upgrades) the database at `path`; ':memory:' gives a private one for tests. */
export function openDatabase(path) {
  const database = new DatabaseSync(path);
  database.exec(PRAGMAS);
  migrate(database);
  return database;
}

/** A consistent copy of the whole database in one file, safe to take while the service runs. */
export function backupDatabase(database, target) {
  database.prepare('VACUUM INTO ?').run(target);
}
