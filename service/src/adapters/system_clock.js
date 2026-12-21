// The real time, for the running service; the tests pass a clock they move by hand.
export class SystemClock {
  now() {
    return new Date();
  }
}
