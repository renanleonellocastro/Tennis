// Small helpers to draw charts as SVG text: scales, round axis steps and paths.
const STEP_FACTORS = [1, 2, 5, 10];

/** Maps a value of the domain to the range, as a straight line. */
export function linearScale([domainMin, domainMax], [rangeMin, rangeMax]) {
  const span = domainMax - domainMin || 1;
  return (value) => rangeMin + ((value - domainMin) / span) * (rangeMax - rangeMin);
}

/** A round step (1, 2 or 5 times a power of ten) that splits the span into about count parts. */
export function niceStep(span, count) {
  const rough = span / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  return power * STEP_FACTORS.find((factor) => factor * power >= rough);
}

/** The domain widened to whole steps, and the ticks inside it. */
export function niceTicks(min, max, count) {
  const step = niceStep(max - min || 1, count);
  const low = Math.floor(min / step) * step;
  const high = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, index) => low + index * step);
  return { domain: [low, high], ticks };
}

export function round(value) {
  return Math.round(value * 10) / 10;
}

export function linePath(points) {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${round(x)},${round(y)}`).join('');
}

/** A step line: flat until the next point, then straight up or down, closed back to the baseline. */
export function stepAreaPath(points, baseline) {
  const steps = points.flatMap(([x, y], index) => (index === 0 ? [[x, y]] : [[x, points[index - 1][1]], [x, y]]));
  const [lastX] = points.at(-1);
  return `${linePath([[points[0][0], baseline], ...steps, [lastX, baseline]])}Z`;
}

/** An SVG element as text; attributes with null values are left out. Callers escape text values first. */
export function element(name, attributes, content = '') {
  const text = Object.entries(attributes).filter(([, value]) => value !== null && value !== undefined)
    .map(([key, value]) => ` ${key}="${value}"`).join('');
  return `<${name}${text}>${content}</${name}>`;
}
