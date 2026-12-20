// Numbers, durations and dates in the language of the page.
const SECONDS_PER_MINUTE = 60;
const METERS_PER_KM = 1000;
const PERCENT = 100;

export function createFormat(locale) {
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const tenth = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  return Object.freeze({
    number: (value) => integer.format(value),
    percent: (ratio) => `${integer.format(ratio * PERCENT)}%`,
    km: (meters) => tenth.format(meters / METERS_PER_KM),
    minutes: (seconds) => integer.format(Math.round(seconds / SECONDS_PER_MINUTE)),
    date: (isoText) => (isoText === null ? '' : date.format(new Date(isoText))),
  });
}

/** Whole minutes and the seconds left, for texts like "3 min 20 s". */
export function minutesAndSeconds(seconds) {
  const whole = Math.round(seconds);
  return { minutes: Math.floor(whole / SECONDS_PER_MINUTE), seconds: whole % SECONDS_PER_MINUTE };
}
