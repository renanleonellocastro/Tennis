// How field values read: text as the official decoder reads it, and the transforms of the profile.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeText, developerValue, profiledValue } from '../js/fit/field_values.js';

const NUL = 0;
const BAD_UTF8 = 0xff;
const UINT8 = 0x02;
const STRING = 0x07;
const SCALE = 1000;

function bytesOf(text) {
  return [...new TextEncoder().encode(text)];
}

test('text drops its trailing NULs', () => {
  assert.equal(decodeText([...bytesOf('ace'), NUL, NUL]), 'ace');
});

test('text holding several strings reads as a list', () => {
  assert.deepEqual(decodeText([...bytesOf('ace'), NUL, ...bytesOf('let')]), ['ace', 'let']);
});

test('text drops bytes that are not UTF-8', () => {
  assert.equal(decodeText([...bytesOf('a'), BAD_UTF8, ...bytesOf('ce')]), 'ace');
});

test('text of NULs only has no value', () => {
  assert.equal(decodeText([NUL, NUL]), undefined);
});

test('a developer value of one element is that element', () => {
  assert.equal(developerValue([7], UINT8), 7);
});

test('a developer text value reads as text', () => {
  assert.equal(developerValue(bytesOf('ace'), STRING), 'ace');
});

test('a field without scale or type keeps its value', () => {
  assert.equal(profiledValue(SCALE, { name: 'num_laps' }), SCALE);
});
