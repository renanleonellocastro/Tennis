// The programs as they really start: the server and the backup command, each in its own process.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { TEST_SECRET } from '../helpers/test_config.js';

const run = promisify(execFile);
const source = (relative) => new URL(`../../src/${relative}`, import.meta.url).pathname;

async function withFolder(work) {
  const folder = await mkdtemp(join(tmpdir(), 'tennis-stats-'));
  try {
    await work(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const envOf = (folder) => ({ ...process.env, TENNIS_STATS_SECRET: TEST_SECRET, TENNIS_STATS_DATABASE: join(folder, 'data', 'db.sqlite'), TENNIS_STATS_PORT: '0' });

test('the server starts, creates its database folder and stops cleanly on SIGTERM', () => withFolder(async (folder) => {
  const server = spawn(process.execPath, [source('main.js')], { env: envOf(folder) });
  const [started] = await once(server.stdout, 'data');
  assert.match(started.toString(), /Tennis Stats on http:\/\/localhost:8080/);
  server.kill('SIGTERM');
  const [code] = await once(server, 'exit');
  assert.equal(code, 0);
  assert.ok((await stat(join(folder, 'data', 'db.sqlite'))).size > 0);
}));

test('the backup command writes a copy of the database, and explains itself without a target', () => withFolder(async (folder) => {
  await assert.rejects(run(process.execPath, [source('cli/backup.js')], { env: envOf(folder) }), { code: 2 });
  const env = { ...envOf(folder), TENNIS_STATS_DATABASE: join(folder, 'db.sqlite') };
  await run(process.execPath, [source('cli/backup.js'), join(folder, 'copy.sqlite')], { env });
  assert.ok((await stat(join(folder, 'copy.sqlite'))).size > 0);
}));
