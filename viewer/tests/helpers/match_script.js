// Plays the part of the watch in the tests: packs entries, the setup word and the record field as the watch
// would (mirrors tools/tests/match_script.py). A script is a run of m (my point), o (opponent's point), f (fault).
import {
  ENTRY_RESULT, ENTRY_TIME, FORMAT_VERSION, SCORE_GAMES, SCORE_POINTS, SCORE_SETS, SETUP_FIRST_SERVER, SETUP_FORMAT,
  SETUP_KIND, SETUP_NO_ADVANTAGE, SETUP_SURFACE, SETUP_VERSION, SLOT_SECOND_SERVE, SLOT_SEQUENCE, SLOT_SERVER,
  SLOT_TIE_BREAK, decodeEntry,
} from '../../js/export/layout.js';
import { MatchState } from '../../js/export/match_state.js';
import { FORMATS, ME, OPPONENT, matchConfig } from '../../js/export/rules.js';

export const RESULTS = Object.freeze({ f: 0, m: 1, o: 2 });
export const SECONDS_BETWEEN_ENTRIES = 20;
const SLOTS_PER_RECORD = 3;
const EMPTY_SLOT = [0, 0, 0];

function put(field, value) {
  return ((Number(value) & field.mask) << field.shift) >>> 0;
}

function putPair(fields, values) {
  return (put(fields[ME], values[ME]) | put(fields[OPPONENT], values[OPPONENT])) >>> 0;
}

export function packEntry(result, time = 0) {
  return (put(ENTRY_RESULT, result) | put(ENTRY_TIME, time)) >>> 0;
}

export function packSetup({ matchFormat = 0, isNoAdvantage = false, surface = 0, kind = 0, version = FORMAT_VERSION } = {}) {
  const rules = put(SETUP_VERSION, version) | put(SETUP_FORMAT, matchFormat) | put(SETUP_NO_ADVANTAGE, isNoAdvantage);
  return (rules | put(SETUP_FIRST_SERVER, ME) | put(SETUP_SURFACE, surface) | put(SETUP_KIND, kind)) >>> 0;
}

export function config(matchFormat = 0) {
  return matchConfig(FORMATS[matchFormat], false, ME);
}

/** The decoded entries of a script, twenty seconds apart. */
export function entriesOf(script) {
  return [...script].map((letter, index) => decodeEntry(packEntry(RESULTS[letter], SECONDS_BETWEEN_ENTRIES * (index + 1))));
}

/** A match state after every entry of the script. */
export function play(script, matchConfig = config()) {
  const state = new MatchState(matchConfig);
  entriesOf(script).forEach((entry) => state.apply(entry));
  return state;
}

function header(sequence, state) {
  const flags = put(SLOT_SECOND_SERVE, state.isSecondServe) | put(SLOT_TIE_BREAK, state.isTieBreak);
  return (put(SLOT_SEQUENCE, sequence) | put(SLOT_SERVER, state.server) | flags) >>> 0;
}

function packScore(state) {
  return (putPair(SCORE_POINTS, state.points) | putPair(SCORE_GAMES, state.games) | putPair(SCORE_SETS, state.sets)) >>> 0;
}

/** Header, entry and score of every entry, oldest first, as the watch engine would see them. */
export function triplesOf(script, matchConfig = config()) {
  const state = new MatchState(matchConfig);
  return entriesOf(script).map((entry, index) => {
    const slotHeader = header(index + 1, state);
    state.apply(entry);
    return [slotHeader, packEntry(entry.result, entry.time), packScore(state)];
  });
}

function fieldValue(triples) {
  const newestFirst = triples.toReversed().slice(0, SLOTS_PER_RECORD);
  const padding = new Array(SLOTS_PER_RECORD - newestFirst.length).fill(EMPTY_SLOT);
  return [...newestFirst, ...padding].flat();
}

/** The record field after each entry, as if the watch wrote one record for every entry. */
export function recordValues(script, matchConfig = config()) {
  const triples = triplesOf(script, matchConfig);
  return triples.map((_, index) => fieldValue(triples.slice(0, index + 1)));
}
