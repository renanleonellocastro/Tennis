// Two or more saved matches side by side: one row per metric, with the best value of the row marked.
import { metricsOfKind } from './metric_catalog.js';

function valueOf(match, key) {
  return match.summary.metrics[key] ?? null;
}

function bestIndexes(values, isHigherBetter) {
  const known = values.filter((value) => value !== null);
  if (known.length < 2 || new Set(known).size === 1) {
    return [];
  }
  const best = isHigherBetter ? Math.max(...known) : Math.min(...known);
  return values.flatMap((value, index) => (value === best ? [index] : []));
}

function rowOf(metric, matches) {
  const values = matches.map((match) => valueOf(match, metric.key));
  return { metric, values, best: bestIndexes(values, metric.isHigherBetter) };
}

/** The rows of the comparison; matches and practices mixed compare only what a match has. */
export function compareMatches(matches) {
  const kind = matches.every((match) => match.kind === 'practice') ? 'practice' : 'match';
  return metricsOfKind(kind).map((metric) => rowOf(metric, matches));
}
