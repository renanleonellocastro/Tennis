// The charts of the report, drawn once their box has a width and again when it changes.
import { courtChart } from './sections/court.js';
import { heartChart } from './sections/heart.js';
import { momentumChart } from './sections/momentum.js';

export const CHARTS = Object.freeze({ momentum: momentumChart, heart: heartChart, court: courtChart });

export function chartId(name) {
  return `chart-${name}`;
}
