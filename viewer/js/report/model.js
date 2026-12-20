// The report of a snapshot: everything the page shows, computed again from the packed entries with the same
// replay as the converter, so a shared link and the file give the very same numbers.
import { ENDING_NAMES, decodeEntry, decodeSetup, nameAt, KIND_NAMES, SURFACE_NAMES } from '../export/layout.js';
import { configOf } from '../export/match_reader.js';
import { hasOutcome, Outcome } from '../export/match_state.js';
import { scoreText, statisticsDocument } from '../export/match_document.js';
import { outSidesDocument } from '../export/out_sides.js';
import { successPercent } from '../export/practice.js';
import { replay } from '../export/replay.js';
import { PLAYER_NAMES } from '../export/rules.js';
import { stakesOf } from './stakes.js';

const DECIMETERS = 10;
const FIRST_SEQUENCE = 1;

function activityOf(snapshot) {
  const [elapsedSeconds, timerSeconds, calories, steps, distanceM] = snapshot.totals;
  const [average, max, min] = snapshot.heart ?? [];
  const heartRate = snapshot.heart === null ? null : { average, max, min };
  return { start: snapshot.start, elapsedSeconds, timerSeconds, calories, steps, distanceM, heartRate };
}

function series(snapshot) {
  const heart = snapshot.hr.map(([time, rate]) => ({ time, rate }));
  const track = snapshot.track?.map(([time, across, along]) => ({ time, across: across / DECIMETERS, along: along / DECIMETERS }));
  return { heart, track: track ?? [] };
}

function pointOf(row, time, stakes) {
  const { situation, slot } = row;
  return {
    sequence: slot.sequence,
    time,
    heartRate: slot.entry.heartRate,
    ...placeOf(situation),
    ...stakes,
    ...resultOf(row),
  };
}

/** Where in the match a point was played and what it could decide. */
function placeOf(situation) {
  return {
    set: situation.setNumber,
    game: situation.gameNumber,
    server: PLAYER_NAMES[situation.server],
    isBreakPoint: situation.isBreakPoint,
    isSetPoint: situation.isSetPoint,
    isTieBreak: situation.isTieBreak,
  };
}

/** Who won the entry and how; a first fault has no winner. */
function resultOf(row) {
  const { entry } = row.slot;
  return {
    winner: row.isPoint ? PLAYER_NAMES[row.situation.winner] : null,
    ending: nameAt(ENDING_NAMES, entry.ending),
    isDoubleFault: row.isPoint && entry.isFault,
    closesSet: hasOutcome(row.outcome, Outcome.SET),
  };
}

function setsOf(replayed, motion) {
  const durations = replayed.statistics.setDurations;
  return replayed.state.setScores.map((score, index) => ({
    number: index + 1,
    games: score.games,
    tieBreakPoints: score.isDecidedByTieBreak ? score.tieBreakPoints : null,
    winner: PLAYER_NAMES[score.winner],
    durationSeconds: durations[index],
    steps: motion[index]?.[0] ?? null,
    distanceM: motion[index]?.[1] ?? null,
  }));
}

/** Each closed game with its server, winner and when it ended on the wall clock of the activity. */
function gamesOf(replayed, points) {
  const closing = points.filter((point, index) => hasOutcome(replayed.rows[index].outcome, Outcome.GAME));
  return replayed.statistics.games.map((game, index) => ({
    set: game.setNumber,
    game: game.gameNumber,
    server: PLAYER_NAMES[game.firstServer],
    winner: PLAYER_NAMES[game.winner],
    isTieBreak: game.isTieBreak,
    durationSeconds: game.durationSeconds,
    endTime: closing[index].time,
  }));
}

function scoreOf(state) {
  return {
    text: scoreText(state),
    finished: state.isFinished,
    winner: state.winner === null ? null : PLAYER_NAMES[state.winner],
    currentGames: state.games,
  };
}

function setupOf(setup, config) {
  return {
    format: config.rules.name,
    isNoAdvantage: setup.isNoAdvantage,
    isDetailed: setup.isDetailed,
    surface: nameAt(SURFACE_NAMES, setup.surface),
    kind: nameAt(KIND_NAMES, setup.kind),
  };
}

/** One entry of the snapshot as the replay reads it; a link without `outs` has no side for any ball out. */
function slotOf(snapshot, word, index) {
  return { sequence: FIRST_SEQUENCE + index, entry: decodeEntry(word), outSide: snapshot.outs?.[index] ?? 0 };
}

function matchReport(snapshot) {
  const setup = decodeSetup(snapshot.setup);
  const config = configOf(setup);
  const slots = snapshot.entries.map((word, index) => slotOf(snapshot, word, index));
  const replayed = replay(config, slots);
  const stakes = stakesOf(config, replayed.rows);
  const points = replayed.rows.map((row, index) => pointOf(row, snapshot.times[index], stakes[index]));
  const [expected, recovered, missing] = snapshot.log;
  return {
    kind: 'match', setup: setupOf(setup, config), score: scoreOf(replayed.state), points,
    sets: setsOf(replayed, snapshot.sets), games: gamesOf(replayed, points), outSides: outSidesDocument(replayed.rows),
    statistics: statisticsDocument(replayed.statistics), log: { expected, recovered, missing },
  };
}

function blockOf([hits, misses, durationSeconds, steps, distanceM], index) {
  const shots = hits + misses;
  return { number: index + 1, hits, misses, shots, successPercent: successPercent(hits, shots), durationSeconds, steps, distanceM };
}

function practiceReport(snapshot) {
  const blocks = snapshot.blocks.map(blockOf);
  const hits = blocks.reduce((sum, block) => sum + block.hits, 0);
  const shots = blocks.reduce((sum, block) => sum + block.shots, 0);
  return { kind: 'practice', blocks, totals: { hits, misses: shots - hits, shots, successPercent: successPercent(hits, shots) } };
}

const REPORTS = { match: matchReport, practice: practiceReport };

/** Everything the page shows; throws an ExportError for a setup this version cannot replay. */
export function buildReport(snapshot) {
  return { ...REPORTS[snapshot.kind](snapshot), activity: activityOf(snapshot), ...series(snapshot) };
}
