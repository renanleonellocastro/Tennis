// A clock the tests move by hand.
export const START = new Date('2026-12-21T12:00:00.000Z');

export class ManualClock {
  constructor(start = START) {
    this.current = new Date(start);
  }

  now() {
    return new Date(this.current);
  }

  advanceMinutes(minutes) {
    this.current = new Date(this.current.getTime() + minutes * 60 * 1000);
  }
}
