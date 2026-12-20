// The second serve of each player and how each player returned the first and the second serve of the other,
// read from the counters of the replay, so a share link made before these cards shows them too. A point played
// on a second serve is a point that began with a first fault; a double fault is a second serve that missed.
import { otherPlayer } from './metrics.js';

// Rates over fewer second serves than this get a small sample tag instead of being hidden.
const SMALL_SAMPLE = 5;

function rate(count, of) {
  return { count, of, value: of === 0 ? null : count / of };
}

/** Whether either player hit a second serve; with none at all the second serve cards stay out. */
export function hasSecondServes(statistics) {
  return statistics.me.second_serve_points + statistics.opponent.second_serve_points > 0;
}

/** Some second serves, but too few for the rate to say much. */
export function isSmallSample(tally) {
  return tally.of > 0 && tally.of < SMALL_SAMPLE;
}

/** The second serves of one player: how many, how many went in, the points won on them and the double faults. */
export function secondServeFacts(statistics, key) {
  const own = statistics[key];
  const hit = own.second_serve_points;
  return {
    inside: rate(hit - own.double_faults, hit),
    won: rate(own.second_serve_points_won, hit),
    doubleFaults: rate(own.double_faults, hit),
  };
}

/** The points one player won returning the first serve that went in and returning the second serve. */
export function returnFacts(statistics, key) {
  const server = statistics[otherPlayer(key)];
  return {
    first: rate(server.first_serves_in - server.first_serve_points_won, server.first_serves_in),
    second: rate(server.second_serve_points - server.second_serve_points_won, server.second_serve_points),
  };
}
