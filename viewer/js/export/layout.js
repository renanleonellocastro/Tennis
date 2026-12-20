// The wire layout of docs/DATA_FORMAT.md: developer field names and the bits packed inside them
// (mirrors tools/tennis_export/layout.py).

export const FORMAT_VERSION = 1;

export const FIELD = Object.freeze({
  pointLog: 'point_log',
  logSize: 'log_size',
  matchSetup: 'match_setup',
  finalScore: 'final_score',
  statistics: 'statistics',
  steps: 'steps',
  distance: 'distance',
  setScore: 'set_score',
  setSteps: 'set_steps',
  setDistance: 'set_distance',
  blockHits: 'block_hits',
  blockMisses: 'block_misses',
});

export const RESULT_FAULT = 0;
export const ENDING_NAMES = Object.freeze(['none', 'winner', 'ace', 'error_net', 'error_out']);
export const ENDING_ERROR_OUT = 4;
// Where a ball out went, seen by the player who hit it. Code zero is an ending that is not a ball
// out, or a ball out from a version that did not ask where it went.
export const OUT_SIDE_NAMES = Object.freeze(['unknown', 'long', 'wide_left', 'wide_right', 'own_side']);
// Code zero of a tag means the player did not set it.
export const SURFACE_NAMES = Object.freeze([null, 'clay', 'hard', 'grass']);
export const KIND_NAMES = Object.freeze([null, 'match', 'friendly']);
export const NO_VALUE = 0xffffffff;
export const MAX_STORED_POINTS = 127;
const WORDS_PER_SLOT = 3;
const EMPTY_SEQUENCE = 0;

function bits(shift, width) {
  return Object.freeze({ shift, width, mask: 2 ** width - 1 });
}

export function readBits(field, word) {
  return (word >>> field.shift) & field.mask;
}

export function clearBits(field, word) {
  return (word & ~(field.mask << field.shift)) >>> 0;
}

export const ENTRY_RESULT = bits(0, 2);
export const ENTRY_ENDING = bits(2, 3);
export const ENTRY_HEART_RATE = bits(5, 8);
export const ENTRY_TIME = bits(13, 18);

export const SLOT_SEQUENCE = bits(0, 16);
export const SLOT_SERVER = bits(16, 1);
export const SLOT_SECOND_SERVE = bits(17, 1);
export const SLOT_TIE_BREAK = bits(18, 1);
export const SLOT_OUT_SIDE = bits(19, 3);

export const SCORE_POINTS = [bits(0, 7), bits(7, 7)];
export const SCORE_GAMES = [bits(14, 4), bits(18, 4)];
export const SCORE_SETS = [bits(22, 2), bits(24, 2)];

export const SETUP_VERSION = bits(0, 4);
export const SETUP_FORMAT = bits(4, 3);
export const SETUP_NO_ADVANTAGE = bits(7, 1);
export const SETUP_DETAILED = bits(8, 1);
export const SETUP_FIRST_SERVER = bits(9, 1);
export const SETUP_SURFACE = bits(10, 2);
export const SETUP_KIND = bits(12, 2);

/** The name of a code, or null for a code this version does not know. */
export function nameAt(names, code) {
  return code < names.length ? names[code] : null;
}

/** One point log entry, as source/model/PointEntry.mc packs it. */
export function decodeEntry(word) {
  const result = readBits(ENTRY_RESULT, word);
  return Object.freeze({
    result,
    ending: readBits(ENTRY_ENDING, word),
    heartRate: readBits(ENTRY_HEART_RATE, word) || null,
    time: readBits(ENTRY_TIME, word),
    isFault: result === RESULT_FAULT,
    winner: result - 1,
  });
}

function readPair(fields, word) {
  return [readBits(fields[0], word), readBits(fields[1], word)];
}

export function decodeScore(word) {
  return { points: readPair(SCORE_POINTS, word), games: readPair(SCORE_GAMES, word), sets: readPair(SCORE_SETS, word) };
}

/** One entry as the record field carries it; `word` keeps the packed entry for the share link. */
export function decodeSlot(header, entry, score) {
  return Object.freeze({
    sequence: readBits(SLOT_SEQUENCE, header),
    server: readBits(SLOT_SERVER, header),
    isSecondServe: Boolean(readBits(SLOT_SECOND_SERVE, header)),
    isTieBreak: Boolean(readBits(SLOT_TIE_BREAK, header)),
    outSide: readBits(SLOT_OUT_SIDE, header),
    entry: decodeEntry(entry),
    score: decodeScore(score),
    word: entry,
  });
}

/** Two slots are the same entry when every decoded value agrees, as Python compares its dataclasses. */
export function sameSlot(first, second) {
  return slotKey(first) === slotKey(second);
}

function slotKey(slot) {
  const { entry, score } = slot;
  const decoded = [slot.sequence, slot.server, slot.isSecondServe, slot.isTieBreak, slot.outSide];
  return JSON.stringify([decoded, entry.result, entry.ending, entry.heartRate, entry.time, score]);
}

/** The point log value of a record, or null when the record has none or was written before the first one. */
export function writtenPointLog(developer) {
  const words = developer[FIELD.pointLog];
  return words === undefined || words[0] === NO_VALUE ? null : words;
}

export function newestSequence(words) {
  return readBits(SLOT_SEQUENCE, words[0]);
}

/** The filled slots of one record field value, newest first. */
export function decodeSlots(words) {
  const slots = [];
  for (let start = 0; start + WORDS_PER_SLOT <= words.length; start += WORDS_PER_SLOT) {
    slots.push(decodeSlot(words[start], words[start + 1], words[start + 2]));
  }
  return slots.filter((slot) => slot.sequence !== EMPTY_SEQUENCE);
}

export function decodeSetup(word) {
  return Object.freeze({
    version: readBits(SETUP_VERSION, word),
    matchFormat: readBits(SETUP_FORMAT, word),
    isNoAdvantage: Boolean(readBits(SETUP_NO_ADVANTAGE, word)),
    isDetailed: Boolean(readBits(SETUP_DETAILED, word)),
    firstServer: readBits(SETUP_FIRST_SERVER, word),
    surface: readBits(SETUP_SURFACE, word),
    kind: readBits(SETUP_KIND, word),
  });
}
