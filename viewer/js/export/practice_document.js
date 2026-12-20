// The practice part of practice.json and the rows of blocks.csv (mirrors tools/tennis_export/practice_document.py).
import { FIELD } from './layout.js';
import { successPercent } from './practice.js';

const LAP_TIMER = 'total_timer_time';
const TOTAL = 'total';
export const BLOCK_COLUMNS = Object.freeze([
  'block', 'hits', 'misses', 'shots', 'success_percent', 'duration_seconds', 'steps', 'distance_m',
]);

function countsDocument(hits, misses) {
  const shots = hits + misses;
  return { hits, misses, shots, success_percent: successPercent(hits, shots) };
}

/** The time is what the timer counted while the block was open, so a pause is left out. */
function blockDocument(block) {
  return {
    block: block.number,
    ...countsDocument(block.hits, block.misses),
    duration_seconds: block.lap.native[LAP_TIMER] ?? null,
    steps: block.lap.developer[FIELD.setSteps] ?? null,
    distance_m: block.lap.developer[FIELD.setDistance] ?? null,
  };
}

function totalsDocument(blocks) {
  const sumOf = (key) => blocks.reduce((sum, block) => sum + block[key], 0);
  return { blocks: blocks.length, ...countsDocument(sumOf('hits'), sumOf('misses')) };
}

export function practiceDocument(blocks) {
  return { blocks: blocks.map(blockDocument), totals: totalsDocument(blocks) };
}

// A lap time is scaled from milliseconds, so Python holds it as a float and writes 60.0, not 60.
const FLOAT_COLUMNS = new Set(['duration_seconds']);

function cell(column, value) {
  if (value === null || value === undefined) {
    return '';
  }
  return FLOAT_COLUMNS.has(column) && Number.isInteger(value) ? `${value}.0` : String(value);
}

/** One row for each block and a last row named total, as text cells; a value that is unknown is left empty. */
export function blockRows(practice) {
  const rows = [...practice.blocks, { ...practice.totals, block: TOTAL }];
  return rows.map((row) => BLOCK_COLUMNS.map((column) => cell(column, row[column])));
}
