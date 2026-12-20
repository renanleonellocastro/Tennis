// Where the balls out went, counted for the player who hit them (mirrors tools/tests/test_cli.py).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeSlot, SLOT_OUT_SIDE } from '../js/export/layout.js';
import { outSideName, outSidesDocument } from '../js/export/out_sides.js';

const ERROR_OUT = 4;
const ME_WINS = 1;

function row(outSide, { ending = ERROR_OUT, isPoint = true } = {}) {
  const slot = decodeSlot(outSide << SLOT_OUT_SIDE.shift, ME_WINS | (ending << 2), 0);
  return { slot, isPoint, situation: { winner: 0 } };
}

test('a ball out reads its side from the header, and a code this version does not know reads unknown', () => {
  assert.deepEqual([1, 2, 3, 4, 0, 7].map((side) => outSideName(row(side))), ['long', 'wide_left', 'wide_right', 'own_side', 'unknown', 'unknown']);
  assert.equal(outSideName(row(0, { ending: 3 })), null);
  assert.equal(outSideName(row(0, { isPoint: false })), null);
});

test('the balls out count for the player who lost the point', () => {
  const counts = outSidesDocument([row(2), row(2), row(4), row(0, { ending: 1 })]);
  assert.deepEqual(counts.opponent, { long: 0, wide_left: 2, wide_right: 0, own_side: 1, unknown: 0 });
  assert.deepEqual(counts.me, { long: 0, wide_left: 0, wide_right: 0, own_side: 0, unknown: 0 });
});
