// Counts the statistics while a log is replayed (mirrors tools/tennis_export/collector.py).
import { ENDING_NAMES } from './layout.js';
import { Outcome, hasOutcome } from './match_state.js';
import { PLAYERS, opponentOf } from './rules.js';
import { MatchStatistics, Stat, statForEnding } from './statistics.js';

const ERROR_ENDINGS = new Set([ENDING_NAMES.indexOf('error_net'), ENDING_NAMES.indexOf('error_out')]);
const NO_ENDING = ENDING_NAMES.indexOf('none');

/** What was at stake right before an entry was applied. */
export function situationBefore(state, entry) {
  return Object.freeze({
    setNumber: state.setScores.length + 1,
    gameNumber: state.games[0] + state.games[1] + 1,
    pointNumber: state.points[0] + state.points[1] + 1,
    server: state.server,
    gameFirstServer: state.gameFirstServer,
    winner: state.pointWinner(entry),
    isSecondServe: state.isSecondServe,
    isTieBreak: state.isTieBreak,
    ...stakesBefore(state),
  });
}

/** Whether the next point can close a game against the server, a set or the match. */
function stakesBefore(state) {
  const isBreakPoint = state.hasBreakPoint(state.receiver);
  const isSetPoint = PLAYERS.some((player) => state.hasSetPoint(player));
  const isMatchPoint = PLAYERS.some((player) => state.hasMatchPoint(player));
  return { isBreakPoint, isSetPoint, isMatchPoint, isDecidingPoint: isBreakPoint || isSetPoint };
}

export class StatisticsCollector {
  constructor() {
    this.statistics = new MatchStatistics();
    this.runPlayer = null;
    this.runLength = 0;
    // The match clock starts at zero, so the first game and set start there.
    this.gameStart = 0;
    this.setStart = 0;
  }

  /** Counts what one applied entry did; a first fault produces no point and counts nothing. */
  record(situation, entry, outcome) {
    if (!hasOutcome(outcome, Outcome.POINT)) {
      return;
    }
    this.recordServe(situation, entry);
    this.recordEnding(situation, entry.ending);
    this.recordRun(situation.winner);
    this.recordBreakPoint(situation);
    this.recordDecidingHeartRate(situation, entry.heartRate);
    this.recordTimes(situation, outcome, entry.time);
  }

  recordServe(situation, entry) {
    const { server, winner, isSecondServe } = situation;
    this.statistics.add(Stat.POINTS_WON, winner);
    this.statistics.add(Stat.SERVICE_POINTS, server);
    if (entry.isFault) {
      this.statistics.add(Stat.DOUBLE_FAULTS, server);
    }
    if (!isSecondServe) {
      this.statistics.add(Stat.FIRST_SERVES_IN, server);
    }
    if (winner === server) {
      this.statistics.add(isSecondServe ? Stat.SECOND_SERVE_POINTS_WON : Stat.FIRST_SERVE_POINTS_WON, server);
    }
  }

  /** A winner or an ace belongs to the player who won the point, an error to the one who lost it. */
  recordEnding(situation, ending) {
    if (ending === NO_ENDING) {
      return;
    }
    const owner = ERROR_ENDINGS.has(ending) ? opponentOf(situation.winner) : situation.winner;
    this.statistics.add(statForEnding(ending), owner);
  }

  recordRun(winner) {
    this.runLength = winner === this.runPlayer ? this.runLength + 1 : 1;
    this.runPlayer = winner;
    this.statistics.raiseTo(Stat.LONGEST_RUN, winner, this.runLength);
  }

  recordBreakPoint(situation) {
    if (!situation.isBreakPoint) {
      return;
    }
    const holder = opponentOf(situation.server);
    this.statistics.add(Stat.BREAK_POINT_CHANCES, holder);
    if (situation.winner === holder) {
      this.statistics.add(Stat.BREAK_POINTS_WON, holder);
    }
  }

  recordDecidingHeartRate(situation, heartRate) {
    if (situation.isDecidingPoint && heartRate !== null) {
      this.statistics.decidingHeartRates.push(heartRate);
    }
  }

  recordTimes(situation, outcome, time) {
    this.statistics.notePointTime(time);
    if (hasOutcome(outcome, Outcome.GAME)) {
      this.recordGame(situation, time);
    }
    if (hasOutcome(outcome, Outcome.SET)) {
      this.statistics.setDurations.push(time - this.setStart);
      this.setStart = time;
    }
  }

  recordGame(situation, time) {
    this.statistics.games.push(gameRecord(situation, time - this.gameStart));
    this.gameStart = time;
    if (!situation.isTieBreak) {
      this.recordServiceGame(situation);
    }
  }

  recordServiceGame(situation) {
    this.statistics.add(Stat.SERVICE_GAMES_PLAYED, situation.server);
    if (situation.winner === situation.server) {
      this.statistics.add(Stat.SERVICE_GAMES_WON, situation.server);
    }
  }
}

function gameRecord(situation, durationSeconds) {
  return Object.freeze({
    setNumber: situation.setNumber,
    gameNumber: situation.gameNumber,
    firstServer: situation.gameFirstServer,
    winner: situation.winner,
    isTieBreak: situation.isTieBreak,
    durationSeconds,
  });
}
