// Runs of each player: the most points in a row as balls, the most games in a row as tiles, and the biggest
// recovery of the point difference while behind.
import { runFacts } from '../../report/runs.js';
import { hasPlayedPoint } from '../../report/tally.js';
import { CLASS_OF } from '../context.js';
import { card } from './card.js';
import { ballRow, playerColumns, stat } from './parts.js';

function tiles(count, className) {
  const tile = `<i class="held ${className}"></i>`;
  return `<span class="held-row" aria-hidden="true">${tile.repeat(count)}</span>`;
}

function column(ctx, key) {
  const { t } = ctx;
  const facts = runFacts(ctx.report, key);
  const className = CLASS_OF[key];
  const points = stat({ label: t.runs.points, value: facts.points, className, extra: `<span class="pips" aria-hidden="true">${ballRow(facts.points, facts.points, className)}</span>` });
  const games = stat({ label: t.runs.games, value: facts.games, className, extra: facts.games > 0 ? tiles(facts.games, className) : '' });
  return points + games + stat({ label: t.runs.recovery, value: facts.recovery, className, parts: `<small>${t.runsRecoveryUnit}</small>` });
}

export function runsSection(ctx) {
  if (!hasPlayedPoint(ctx.report)) {
    return '';
  }
  return card({ id: 'runs', title: ctx.t.runsTitle, hint: ctx.t.runsHint, body: playerColumns(ctx, (key) => column(ctx, key)) });
}
