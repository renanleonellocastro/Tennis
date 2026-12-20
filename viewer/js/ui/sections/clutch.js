// The big points as two scoreboards: at 30-30, at deuce or the deciding point, game points, set points and tie
// breaks, a ball for each one played and filled when the player won it. Situations nobody met are left out.
import { clutchLines } from '../../report/clutch.js';
import { CLASS_OF } from '../context.js';
import { joined } from '../html.js';
import { card } from './card.js';
import { boardLine, scoreboards } from './parts.js';

/** Without advantage the point at 40-40 decides the game, so it gets its own name. */
function labelOf({ t, report }, key) {
  return key === 'deuce' && report.setup.isNoAdvantage ? t.clutch.decidingPoint : t.clutch[key];
}

export function clutchSection(ctx) {
  const lines = clutchLines(ctx.report);
  if (lines.length === 0) {
    return '';
  }
  const linesOf = (key) => joined(lines, (line) => boardLine(ctx, { label: labelOf(ctx, line.key), part: line[key].count, whole: line[key].of, filledClass: CLASS_OF[key] }));
  return card({ id: 'clutch', title: ctx.t.clutchTitle, body: scoreboards(ctx, linesOf) });
}
