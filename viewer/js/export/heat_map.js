// The heat_map entry of match.json (mirrors the counting part of tools/tennis_export/heatmap.py; the page draws
// its own picture instead of heatmap.png).
import { fitToCourt } from './court_fit.js';
import { roundToTenth } from './python_math.js';

export const HEAT_MAP_FILE = 'heatmap.png';
const METHOD = 'principal_axis';
// Fewer positions than this say nothing about where the player stood.
export const MIN_TRACK_POINTS = 10;
// The picture of the converter shows the court and the run back behind it, in bins of one meter.
const HALF_WIDTH_M = 11;
const HALF_LENGTH_M = 20;

function isInView([across, along]) {
  const binAcross = Math.floor(across);
  const binAlong = Math.floor(along);
  return -HALF_WIDTH_M <= binAcross && binAcross < HALF_WIDTH_M && -HALF_LENGTH_M <= binAlong && binAlong < HALF_LENGTH_M;
}

/** The fitted court and its document; null when the track is too short. */
export function heatMap(track) {
  if (track.length < MIN_TRACK_POINTS) {
    return null;
  }
  const fit = fitToCourt(track);
  return { fit, document: heatMapDocument(track, fit) };
}

function heatMapDocument(track, fit) {
  return {
    file: HEAT_MAP_FILE,
    method: METHOD,
    approximate: true,
    track_points: track.length,
    points_drawn: fit.points.filter(isInView).length,
    rotation_degrees: roundToTenth(fit.rotationDegrees),
  };
}
