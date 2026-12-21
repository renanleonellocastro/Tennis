// Runs in its own thread with a memory limit, so a hostile file can only ever stop this thread.
import { parentPort, workerData } from 'node:worker_threads';
import { replyFor } from './worker_reply.js';

parentPort.postMessage(await replyFor(workerData.files));
