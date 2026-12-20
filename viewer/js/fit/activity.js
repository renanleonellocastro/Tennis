import { decodeFit } from './decoder.js';
import { LAP, RECORD, SESSION } from './profile.js';

const EMPTY_MESSAGE = Object.freeze({ native: Object.freeze({}), developer: Object.freeze({}) });

/** The records, laps and sessions of an activity; `session` is the first one, or an empty message. */
export function makeActivity(records, laps, sessions) {
  return { records, laps, sessions, session: sessions[0] ?? EMPTY_MESSAGE };
}

export function readActivity(bytes) {
  const messages = decodeFit(bytes);
  return makeActivity(messages[RECORD], messages[LAP], messages[SESSION]);
}
