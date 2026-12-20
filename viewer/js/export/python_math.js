// The arithmetic of the Python converter, so the viewer prints the very same numbers: Python rounds a tie to
// the even neighbor, sum() compensates its rounding (Neumaier) and fsum() is exact (Shewchuk).

const HALF = 0.5;

function evenNeighbor(value) {
  const floor = Math.floor(value);
  return floor % 2 === 0 ? floor : floor + 1;
}

/** Python round(value): a value exactly halfway goes to the even integer. */
export function roundHalfEven(value) {
  return value - Math.floor(value) === HALF ? evenNeighbor(value) : Math.round(value);
}

/**
 * Python round(value, 1). A tie at the hundredths is only possible for a binary value that is an odd number of
 * quarters (2.25, 2.75), where Python goes to the even tenth; every other value rounds to its nearest tenth.
 */
export function roundToTenth(value) {
  const isTie = Number.isInteger(value * 4) && !Number.isInteger(value * 2);
  return isTie ? evenNeighbor(value * 10) / 10 : Number(value.toFixed(1));
}

/** Python 3.12 sum() over floats. */
export function compensatedSum(values) {
  let total = 0;
  let compensation = 0;
  for (const value of values) {
    const next = total + value;
    compensation += Math.abs(total) >= Math.abs(value) ? total - next + value : value - next + total;
    total = next;
  }
  return Number.isFinite(compensation) && compensation !== 0 ? total + compensation : total;
}

function addPartial(partials, value) {
  let carried = value;
  const kept = [];
  for (const partial of partials) {
    const [high, low] = Math.abs(carried) < Math.abs(partial) ? [partial, carried] : [carried, partial];
    const sum = high + low;
    const error = low - (sum - high);
    if (error !== 0) {
      kept.push(error);
    }
    carried = sum;
  }
  return carried === 0 ? kept : [...kept, carried];
}

/** Python math.fsum(): the exact sum, rounded once. */
export function exactSum(values) {
  let partials = [];
  for (const value of values) {
    partials = addPartial(partials, value);
  }
  return roundPartials(partials);
}

function roundPartials(partials) {
  let index = partials.length - 1;
  let high = partials[index] ?? 0;
  let low = 0;
  while (index > 0) {
    const sum = high + partials[--index];
    low = partials[index] - (sum - high);
    high = sum;
    if (low !== 0) {
      break;
    }
  }
  return correctedHalfway(partials, index, high, low);
}

/** Python's last step of fsum: a result exactly halfway between two floats is decided by the next partial. */
function correctedHalfway(partials, index, high, low) {
  const isHalfway = index > 0 && ((low < 0 && partials[index - 1] < 0) || (low > 0 && partials[index - 1] > 0));
  if (!isHalfway) {
    return high;
  }
  const doubled = low * 2;
  const candidate = high + doubled;
  return doubled === candidate - high ? candidate : high;
}

/** Python statistics.fmean(). */
export function exactMean(values) {
  return exactSum(values) / values.length;
}

/** Python statistics.median(). */
export function median(values) {
  const ordered = [...values].sort((first, second) => first - second);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 === 1 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
}

/** Python integer division, //. */
export function floorDivide(dividend, divisor) {
  return Math.floor(dividend / divisor);
}
