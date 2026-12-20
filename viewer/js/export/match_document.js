// The match part of match.json: configuration, score, sets, games and statistics
// (mirrors tools/tennis_export/match_document.py).
import { FIELD, KIND_NAMES, SURFACE_NAMES, nameAt } from './layout.js';
import { outSidesDocument } from './out_sides.js';
import { roundToTenth } from './python_math.js';
import { ME, OPPONENT, PLAYERS, PLAYER_NAMES } from './rules.js';
import { lapTotal } from './set_laps.js';
import { STAT_NAMES } from './statistics.js';

const DETAIL_LEVELS = ['simple', 'detailed'];

function configDocument(match) {
  return {
    format: match.replay.config.rules.name,
    no_advantage: match.setup.isNoAdvantage,
    detail_level: DETAIL_LEVELS[Number(match.setup.isDetailed)],
    first_server: PLAYER_NAMES[match.setup.firstServer],
  };
}

function tagsDocument(setup) {
  return { surface: nameAt(SURFACE_NAMES, setup.surface), kind: nameAt(KIND_NAMES, setup.kind) };
}

export function setText(score) {
  const games = `${score.games[ME]}-${score.games[OPPONENT]}`;
  return score.isDecidedByTieBreak ? `${games}(${score.tieBreakPoints[ME]}-${score.tieBreakPoints[OPPONENT]})` : games;
}

/** A match that stops right after a set has no open set: its next set has neither a game nor a point. */
export function hasOpenSet(state) {
  const isPlayed = state.games.some(Boolean) || state.points.some(Boolean);
  return !state.isFinished && (isPlayed || state.setScores.length === 0);
}

/** Closed sets as on a scoreboard, then the games of the set that was still open, when there is one. */
export function scoreText(state) {
  const parts = state.setScores.map(setText);
  if (hasOpenSet(state)) {
    parts.push(`${state.games[ME]}-${state.games[OPPONENT]}`);
  }
  return parts.join(' ');
}

function scoreDocument(state) {
  return {
    sets: state.setScores.map((score) => [...score.games]),
    current_games: state.games,
    current_points: PLAYERS.map((player) => state.displayPoints(player)),
    text: scoreText(state),
  };
}

function setDocument(index, score, duration) {
  return {
    set: index + 1,
    games: [...score.games],
    tie_break_points: score.isDecidedByTieBreak ? [...score.tieBreakPoints] : null,
    winner: PLAYER_NAMES[score.winner],
    duration_seconds: duration,
  };
}

/** Steps and meters add up over every lap of the set; laps is null when they could not be placed in time. */
function motionDocument(laps) {
  return {
    steps: lapTotal(laps, FIELD.setSteps),
    distance_m: lapTotal(laps, FIELD.setDistance),
    laps: laps === null ? null : laps.length,
  };
}

function setDocuments(replay, setLaps) {
  const durations = replay.statistics.setDurations;
  return replay.state.setScores.map((score, index) => ({
    ...setDocument(index, score, durations[index]),
    ...motionDocument(setLaps === null ? null : setLaps[index]),
  }));
}

function gameDocument(game) {
  return {
    set: game.setNumber,
    game: game.gameNumber,
    server: PLAYER_NAMES[game.firstServer],
    winner: PLAYER_NAMES[game.winner],
    tie_break: game.isTieBreak,
    duration_seconds: game.durationSeconds,
  };
}

function derivedStatistics(statistics, player) {
  return {
    first_serve_percent: statistics.firstServePercent(player),
    second_serve_points: statistics.secondServePoints(player),
    return_games_played: statistics.returnGamesPlayed(player),
    return_games_won: statistics.returnGamesWon(player),
    break_points_faced: statistics.breakPointsFaced(player),
    break_points_saved: statistics.breakPointsSaved(player),
  };
}

function playerStatistics(statistics, player) {
  const counted = Object.fromEntries(STAT_NAMES.map((name, stat) => [name, statistics.count(stat, player)]));
  return { ...counted, ...derivedStatistics(statistics, player) };
}

/** A ratio with nothing to divide stays unknown instead of turning into zero. */
function oneDecimal(value) {
  return value === null ? null : roundToTenth(value);
}

export function statisticsDocument(statistics) {
  return {
    me: playerStatistics(statistics, ME),
    opponent: playerStatistics(statistics, OPPONENT),
    average_seconds_between_points: oneDecimal(statistics.averageSecondsBetweenPoints()),
    average_deciding_heart_rate: statistics.averageDecidingHeartRate(),
  };
}

export function matchDocument(match, setLaps) {
  const { state, statistics } = match.replay;
  return {
    config: configDocument(match),
    tags: tagsDocument(match.setup),
    finished: state.isFinished,
    winner: state.winner === null ? null : PLAYER_NAMES[state.winner],
    score: scoreDocument(state),
    sets: setDocuments(match.replay, setLaps),
    games: statistics.games.map(gameDocument),
    statistics: statisticsDocument(statistics),
    out_sides: outSidesDocument(match.replay.rows),
  };
}
