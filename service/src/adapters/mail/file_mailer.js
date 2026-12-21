// For development and the end to end tests: each message becomes a JSON file in a folder, newest last by name.
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export class FileMailer {
  constructor(directory, clock) {
    this.directory = directory;
    this.clock = clock;
  }

  async send(message) {
    await mkdir(this.directory, { recursive: true });
    const name = `${this.clock.now().getTime()}-${randomUUID()}.json`;
    await writeFile(join(this.directory, name), JSON.stringify(message), { mode: 0o600 });
  }
}
