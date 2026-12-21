// Times are stored as ISO 8601 text in UTC, which sorts and compares as plain text.
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export function isoOf(date) {
  return date.toISOString();
}

export function minutesAfter(date, minutes) {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}

export function daysAfter(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}
