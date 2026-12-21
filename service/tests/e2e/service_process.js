// The real service in its own process, on a free port, with a fresh database and the email written to files, for
// the browser tests and the screenshots.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TEST_SECRET } from '../helpers/test_config.js';

const MAIN = new URL('../../src/main.js', import.meta.url).pathname;

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

export class ServiceProcess {
  /** extraEnv adds settings, such as the AdSense ids. */
  static async start(extraEnv = {}) {
    const folder = await mkdtemp(join(tmpdir(), 'tennis-stats-e2e-'));
    const port = await freePort();
    const baseUrl = `http://localhost:${port}`;
    const env = { ...process.env, TENNIS_STATS_SECRET: TEST_SECRET, TENNIS_STATS_PORT: String(port), TENNIS_STATS_BASE_URL: baseUrl };
    Object.assign(env, { TENNIS_STATS_DATABASE: join(folder, 'db.sqlite'), TENNIS_STATS_MAILER: 'file', TENNIS_STATS_MAIL_DIRECTORY: join(folder, 'mail'), ...extraEnv });
    const child = spawn(process.execPath, [MAIN], { env, stdio: ['ignore', 'pipe', 'inherit'] });
    await once(child.stdout, 'data');
    return new ServiceProcess(child, folder, baseUrl);
  }

  constructor(child, folder, baseUrl) {
    this.child = child;
    this.folder = folder;
    this.baseUrl = baseUrl;
  }

  /** The sign in link of the newest email. */
  async lastLink() {
    const directory = join(this.folder, 'mail');
    const newest = (await readdir(directory)).sort().at(-1);
    const message = JSON.parse(await readFile(join(directory, newest), 'utf8'));
    return /(https?:\/\/\S+)/.exec(message.text)[1];
  }

  async stop() {
    this.child.kill('SIGTERM');
    await once(this.child, 'exit');
    await rm(this.folder, { recursive: true, force: true });
  }
}
