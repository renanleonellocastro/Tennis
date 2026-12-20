// The numbers of a match for both players (mirrors tools/tennis_export/statistics.py).
import { floorDivide } from './python_math.js';
import { PLAYERS, opponentOf } from './rules.js';

const PERCENT = 100;
const ENDING_WINNER = 1;

/** The counters kept for each player, in the order of the watch and of the statistics field. */
export const STAT_NAMES = Object.freeze([
  'service_points',
  'first_serves_in',
  'first_serve_points_won',
  'second_serve_points_won',
  'double_faults',
  'service_games_played',
  'service_games_won',
  'break_point_chances',
  'break_points_won',
  'points_won',
  'longest_run',
  // The next four keep the order of the ending codes, so an ending maps straight to its counter.
  'winners',
  'aces',
  'errors_net',
  'errors_out',
]);

export const Stat = Object.freeze(Object.fromEntries(STAT_NAMES.map((name, index) => [name.toUpperCase(), index])));

export function statForEnding(ending) {
  return Stat.WINNERS + ending - ENDING_WINNER;
}

function slotOf(stat, player) {
  return stat * PLAYERS.length + player;
}

/** Filled in by the collector while the log is replayed; the documents only read it. */
export class MatchStatistics {
  constructor() {
    this.counts = new Array(STAT_NAMES.length * PLAYERS.length).fill(0);
    this.games = [];
    this.setDurations = [];
    this.pointTimes = { count: 0, first: 0, last: 0 };
    this.decidingHeartRates = [];
  }

  add(stat, player) {
    this.counts[slotOf(stat, player)] += 1;
  }

  raiseTo(stat, player, value) {
    this.counts[slotOf(stat, player)] = Math.max(value, this.count(stat, player));
  }

  notePointTime(time) {
    const { count, first } = this.pointTimes;
    this.pointTimes = { count: count + 1, first: count === 0 ? time : first, last: time };
  }

  count(stat, player) {
    return this.counts[slotOf(stat, player)];
  }

  /** Rounded to a whole percent; null before the player has served, where the watch shows zero. */
  firstServePercent(player) {
    const served = this.count(Stat.SERVICE_POINTS, player);
    if (served === 0) {
      return null;
    }
    return floorDivide(this.count(Stat.FIRST_SERVES_IN, player) * PERCENT + floorDivide(served, 2), served);
  }

  secondServePoints(player) {
    return this.count(Stat.SERVICE_POINTS, player) - this.count(Stat.FIRST_SERVES_IN, player);
  }

  returnGamesPlayed(player) {
    return this.count(Stat.SERVICE_GAMES_PLAYED, opponentOf(player));
  }

  returnGamesWon(player) {
    return this.returnGamesPlayed(player) - this.count(Stat.SERVICE_GAMES_WON, opponentOf(player));
  }

  breakPointsFaced(player) {
    return this.count(Stat.BREAK_POINT_CHANCES, opponentOf(player));
  }

  breakPointsSaved(player) {
    return this.breakPointsFaced(player) - this.count(Stat.BREAK_POINTS_WON, opponentOf(player));
  }

  /** Null until two points were played, where the watch shows zero. */
  averageSecondsBetweenPoints() {
    const { count, first, last } = this.pointTimes;
    return count < 2 ? null : (last - first) / (count - 1);
  }

  /** Average over the break and set points that carried a heart rate; null when none did. */
  averageDecidingHeartRate() {
    const samples = this.decidingHeartRates.length;
    if (samples === 0) {
      return null;
    }
    const total = this.decidingHeartRates.reduce((sum, rate) => sum + rate, 0);
    return floorDivide(total + floorDivide(samples, 2), samples);
  }
}
