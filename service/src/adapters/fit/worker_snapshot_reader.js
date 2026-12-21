// Parses uploads off the main thread: each read gets a fresh worker with a memory limit and a deadline, so a file
// built to hang or to exhaust the parser never stalls the service.
import { Worker } from 'node:worker_threads';
import { ExportError } from '../../../../viewer/js/export/export_error.js';

const WORKER_URL = new URL('./snapshot_worker.js', import.meta.url);
export const DEFAULT_LIMITS = Object.freeze({ timeoutMs: 15000, memoryMb: 256 });

function settle(worker, timer, finish) {
  return (outcome) => {
    clearTimeout(timer);
    worker.terminate();
    finish(outcome);
  };
}

export class WorkerSnapshotReader {
  constructor(limits = DEFAULT_LIMITS, workerUrl = WORKER_URL) {
    this.limits = limits;
    this.workerUrl = workerUrl;
  }

  /** The snapshot of the files, as readSnapshot gives it; an ExportError otherwise. */
  read(files) {
    return new Promise((resolve, reject) => this.start(files, resolve, reject));
  }

  start(files, resolve, reject) {
    const resourceLimits = { maxOldGenerationSizeMb: this.limits.memoryMb };
    const worker = new Worker(this.workerUrl, { workerData: { files }, resourceLimits });
    const fail = () => reject(new ExportError('unexpected'));
    const timer = setTimeout(() => settle(worker, timer, fail)(), this.limits.timeoutMs);
    const done = settle(worker, timer, (reply) => (reply.error ? reject(new ExportError(reply.error.code, reply.error.details)) : resolve(reply.snapshot)));
    worker.once('message', done);
    worker.once('error', settle(worker, timer, fail));
  }
}
