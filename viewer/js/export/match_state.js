// The score of a match, built by applying log entries in order (mirrors tools/tennis_export/match_state.py).
import { ME, OPPONENT, opponentOf } from './rules.js';

const REGULAR_GAME_POINTS = 4;
const DEUCE_POINTS = 3;
const TWO_CLEAR = 2;
const DISPLAY_POINTS = ['0', '15', '30', '40'];
const DISPLAY_ADVANTAGE = 'AD';

/** What one applied entry did, as bit flags; the point that ends a set reports POINT, GAME and SET together. */
export const Outcome = Object.freeze({ FAULT: 0, POINT: 1, GAME: 2, SET: 4, MATCH: 8 });

export function hasOutcome(outcome, flag) {
  return (outcome & flag) === flag && flag !== Outcome.FAULT;
}

function lead(pair, player) {
  return pair[player] - pair[opponentOf(player)];
}

export function setScore(games, lastGamePoints) {
  const isDecidedByTieBreak = Math.abs(games[ME] - games[OPPONENT]) < TWO_CLEAR;
  return Object.freeze({
    games,
    lastGamePoints,
    isDecidedByTieBreak,
    tieBreakPoints: isDecidedByTieBreak ? lastGamePoints : [0, 0],
    winner: games[ME] > games[OPPONENT] ? ME : OPPONENT,
  });
}

export class MatchState {
  constructor(config) {
    this.config = config;
    this.pointsWon = [0, 0];
    this.gamesWon = [0, 0];
    this.setsWon = [0, 0];
    this.closedSets = [];
    this.serviceTurn = 0;
    this.isSecondServe = false;
    this.winner = null;
  }

  apply(entry) {
    if (entry.isFault && !this.isSecondServe) {
      this.isSecondServe = true;
      return Outcome.FAULT;
    }
    return this.awardPoint(this.pointWinner(entry));
  }

  /** Who takes the point when this entry ends one; a double fault goes to the receiver. */
  pointWinner(entry) {
    return entry.isFault ? this.receiver : entry.winner;
  }

  awardPoint(winner) {
    this.isSecondServe = false;
    this.pointsWon[winner] += 1;
    if (this.winsGameWith(this.pointsWon[winner], lead(this.pointsWon, winner))) {
      return Outcome.POINT | this.closeGame(winner);
    }
    return Outcome.POINT;
  }

  closeGame(winner) {
    const isSetOver = this.wouldWinSet(winner);
    this.gamesWon[winner] += 1;
    this.serviceTurn += 1;
    if (isSetOver) {
      return Outcome.GAME | this.closeSet(winner);
    }
    this.pointsWon = [0, 0];
    return Outcome.GAME;
  }

  closeSet(winner) {
    this.setsWon[winner] += 1;
    this.closedSets.push(setScore([...this.gamesWon], this.points));
    this.gamesWon = [0, 0];
    this.pointsWon = [0, 0];
    if (this.setsWon[winner] < this.config.rules.setsToWin) {
      return Outcome.SET;
    }
    this.winner = winner;
    return Outcome.SET | Outcome.MATCH;
  }

  get pointsPlayed() {
    return this.pointsWon[ME] + this.pointsWon[OPPONENT];
  }

  get isTieBreak() {
    const gamesAll = this.config.rules.gamesPerSet;
    return this.isMatchTieBreak || (this.gamesWon[ME] === gamesAll && this.gamesWon[OPPONENT] === gamesAll);
  }

  get isMatchTieBreak() {
    const setsBeforeDecider = this.config.rules.setsToWin - 1;
    const hasMatchTieBreak = this.config.rules.matchTieBreakPoints > 0;
    return hasMatchTieBreak && this.setsWon[ME] === setsBeforeDecider && this.setsWon[OPPONENT] === setsBeforeDecider;
  }

  get gameTarget() {
    if (this.isMatchTieBreak) {
      return this.config.rules.matchTieBreakPoints;
    }
    return this.isTieBreak ? this.config.rules.tieBreakPoints : REGULAR_GAME_POINTS;
  }

  get gameMargin() {
    return this.isTieBreak ? TWO_CLEAR : this.config.gameWinMargin;
  }

  winsGameWith(points, pointsLead) {
    return points >= this.gameTarget && pointsLead >= this.gameMargin;
  }

  wouldWinSet(player) {
    const hasEnoughGames = this.gamesWon[player] + 1 >= this.config.rules.gamesPerSet;
    return this.isTieBreak || (hasEnoughGames && lead(this.gamesWon, player) + 1 >= TWO_CLEAR);
  }

  get server() {
    return this.config.serverAt(this.serviceTurn + this.tieBreakServeTurns);
  }

  get receiver() {
    return opponentOf(this.server);
  }

  get gameFirstServer() {
    return this.config.serverAt(this.serviceTurn);
  }

  /** Inside a tie break the serve passes after the first point and then after every two. */
  get tieBreakServeTurns() {
    return this.isTieBreak ? Math.floor((this.pointsPlayed + 1) / 2) : 0;
  }

  displayPoints(player) {
    const points = this.pointsWon[player];
    if (this.isTieBreak) {
      return String(points);
    }
    if (points < DEUCE_POINTS) {
      return DISPLAY_POINTS[points];
    }
    const hasAdvantage = lead(this.pointsWon, player) > 0 && points > DEUCE_POINTS;
    return hasAdvantage ? DISPLAY_ADVANTAGE : DISPLAY_POINTS[DEUCE_POINTS];
  }

  get points() {
    return [...this.pointsWon];
  }

  get games() {
    return [...this.gamesWon];
  }

  get sets() {
    return [...this.setsWon];
  }

  get setScores() {
    return [...this.closedSets];
  }

  get isFinished() {
    return this.winner !== null;
  }

  hasGamePoint(player) {
    const pointsAfter = this.pointsWon[player] + 1;
    return !this.isFinished && this.winsGameWith(pointsAfter, lead(this.pointsWon, player) + 1);
  }

  hasBreakPoint(player) {
    return !this.isTieBreak && player === this.receiver && this.hasGamePoint(player);
  }

  hasSetPoint(player) {
    return this.hasGamePoint(player) && this.wouldWinSet(player);
  }

  hasMatchPoint(player) {
    return this.hasSetPoint(player) && this.setsWon[player] + 1 >= this.config.rules.setsToWin;
  }
}
