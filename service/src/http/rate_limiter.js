// At most `limit` actions per key in a fixed window, kept in memory: enough for one small server, and a restart
// only ever forgives.
const MAX_KEYS = 10000;

export class RateLimiter {
  constructor({ limit, windowMs, clock }) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.clock = clock;
    this.windows = new Map();
  }

  /** Counts one action of `key`; false when the key already used up its window. */
  tryTake(key) {
    const now = this.clock.now().getTime();
    this.forgetOld(now);
    const current = this.windows.get(key);
    const window = current !== undefined && now - current.start < this.windowMs ? current : { start: now, count: 0 };
    window.count += 1;
    this.windows.set(key, window);
    return window.count <= this.limit;
  }

  forgetOld(now) {
    if (this.windows.size < MAX_KEYS) {
      return;
    }
    for (const [key, window] of this.windows) {
      if (now - window.start >= this.windowMs) {
        this.windows.delete(key);
      }
    }
  }
}
