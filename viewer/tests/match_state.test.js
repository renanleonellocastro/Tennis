// The match tie break of the best of three format (mirrors tools/tests/test_match_state.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ME } from '../js/export/rules.js';
import { config, play } from './helpers/match_script.js';

const MATCH_TIE_BREAK = 1;
const SET_FOR_ME = 'mmmm'.repeat(6);
const SET_FOR_OPPONENT = 'oooo'.repeat(6);
const ONE_SET_ALL = SET_FOR_ME + SET_FOR_OPPONENT;
const NINE_ALL = 'm'.repeat(9) + 'o'.repeat(9);
const DECIDER = 2;

function playMatchTieBreak(script) {
  return play(ONE_SET_ALL + script, config(MATCH_TIE_BREAK));
}

test('a match tie break replaces the third set', () => {
  assert.equal(playMatchTieBreak('').isTieBreak, true);
});

test('a match tie break is not won at ten points one clear', () => {
  assert.equal(playMatchTieBreak(`${NINE_ALL}m`).isFinished, false);
});

test('a match tie break is won at two points clear past ten', () => {
  const state = playMatchTieBreak(`${NINE_ALL}mm`);
  assert.deepEqual([state.winner, state.sets], [ME, [2, 1]]);
});

test('the match tie break counts as a set of one game', () => {
  const decider = playMatchTieBreak(`${NINE_ALL}mm`).setScores[DECIDER];
  assert.deepEqual([decider.games, decider.tieBreakPoints], [[1, 0], [11, 9]]);
});
