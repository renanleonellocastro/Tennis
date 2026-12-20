// Fits a GPS track to a tennis court without calibration (mirrors tools/tennis_export/court_fit.py; the limits
// are in docs/DATA_FORMAT.md).
import { compensatedSum, exactMean, median, roundHalfEven } from './python_math.js';

const EARTH_RADIUS_M = 6_371_000.0;
const RADIANS_PER_SEMICIRCLE = Math.PI / 2 ** 31;
const LOW_PERCENTILE = 0.05;
const HIGH_PERCENTILE = 0.95;
const HALF_TURN_DEGREES = 180.0;
// Python math.degrees multiplies by this one constant, so the result matches to the last bit.
const RADIANS_TO_DEGREES = 180.0 / Math.PI;

/** Semicircles to meters east and north of the middle of the track (flat earth, fine at court size). */
function toLocalMeters(track) {
  const latitudes = track.map(([latitude]) => latitude * RADIANS_PER_SEMICIRCLE);
  const longitudes = track.map(([, longitude]) => longitude * RADIANS_PER_SEMICIRCLE);
  const middle = [exactMean(latitudes), exactMean(longitudes)];
  const eastScale = EARTH_RADIUS_M * Math.cos(middle[0]);
  return latitudes.map((latitude, index) => [
    (longitudes[index] - middle[1]) * eastScale,
    (latitude - middle[0]) * EARTH_RADIUS_M,
  ]);
}

/** The direction in which the points spread the most, in radians from the east axis. */
function principalAngle(points) {
  const meanX = exactMean(points.map(([x]) => x));
  const meanY = exactMean(points.map(([, y]) => y));
  const spreadX = compensatedSum(points.map(([x]) => (x - meanX) ** 2));
  const spreadY = compensatedSum(points.map(([, y]) => (y - meanY) ** 2));
  const spreadXY = compensatedSum(points.map(([x, y]) => (x - meanX) * (y - meanY)));
  return 0.5 * Math.atan2(2 * spreadXY, spreadX - spreadY);
}

/** Turns the points so the direction of the angle becomes the second coordinate (along the court). */
function rotate(points, angle) {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return points.map(([x, y]) => [x * sine - y * cosine, x * cosine + y * sine]);
}

function percentile(values, fraction) {
  const ordered = [...values].sort((first, second) => first - second);
  return ordered[roundHalfEven(fraction * (ordered.length - 1))];
}

/** Across: the median sits on the center line. Along: the two ends of the track sit at equal distance. */
function centered(points) {
  const across = points.map(([value]) => value);
  const along = points.map(([, value]) => value);
  const centerAcross = median(across);
  const centerAlong = (percentile(along, LOW_PERCENTILE) + percentile(along, HIGH_PERCENTILE)) / 2;
  return points.map(([first, second]) => [first - centerAcross, second - centerAlong]);
}

/** Half a turn when needed, so the end where the track starts is always the bottom one. */
function startAtBottom(points) {
  return points[0][1] <= 0 ? points : points.map(([across, along]) => [-across, -along]);
}

/** Track positions in court meters as [across, along] with the court center at zero, and the court direction. */
export function fitToCourt(track) {
  const local = toLocalMeters(track);
  const angle = principalAngle(local);
  const points = startAtBottom(centered(rotate(local, angle)));
  const degrees = angle * RADIANS_TO_DEGREES;
  return { points, rotationDegrees: ((degrees % HALF_TURN_DEGREES) + HALF_TURN_DEGREES) % HALF_TURN_DEGREES };
}
