// The arithmetic of the Python converter, so the viewer prints the very same numbers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compensatedSum, exactMean, exactSum, floorDivide, median, roundHalfEven, roundToTenth } from '../js/export/python_math.js';

// 1e16 + 1 is exactly halfway between two floats; the tiny third value decides which one fsum gives.
const LARGE = 1e16;
const TINY = 1e-16;
const LARGE_PLUS_TWO = 10000000000000002;

test('a value halfway between two integers rounds to the even one', () => {
  assert.deepEqual([roundHalfEven(2.5), roundHalfEven(3.5), roundHalfEven(2.4)], [2, 4, 2]);
});

test('an odd number of quarters rounds to the even tenth', () => {
  assert.deepEqual([roundToTenth(2.25), roundToTenth(2.75), roundToTenth(2.34)], [2.2, 2.8, 2.3]);
});

test('sum compensates the rounding of each addition as Python 3.12 does', () => {
  assert.equal(compensatedSum([0.1, 0.2, 0.3]), 0.6);
});

test('the exact sum of no value is zero', () => {
  assert.equal(exactSum([]), 0);
});

test('the exact sum rounds a total just past halfway up', () => {
  assert.equal(exactSum([LARGE, 1, TINY]), LARGE_PLUS_TWO);
});

test('the exact sum rounds a negative total just past halfway down', () => {
  assert.equal(exactSum([-LARGE, -1, -TINY]), -LARGE_PLUS_TWO);
});

test('the exact sum of values that cancel exactly is the remaining one', () => {
  assert.equal(exactSum([LARGE, 1, -LARGE]), 1);
});

test('the exact mean divides the exact sum', () => {
  assert.equal(exactMean([0.1, 0.2, 0.3]), 0.6 / 3);
});

test('the median of an even count is the mean of the two middle values', () => {
  assert.deepEqual([median([3, 1, 2]), median([4, 1, 3, 2])], [2, 2.5]);
});

test('integer division rounds toward negative infinity', () => {
  assert.equal(floorDivide(-7, 2), -4);
});
