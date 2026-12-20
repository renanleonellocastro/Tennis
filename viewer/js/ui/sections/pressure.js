// Break points as two small scoreboards: for each player the chances converted and the break points saved, each
// chance a ball, filled when it went the way of the player.
import { CLASS_OF } from '../context.js';
import { joined } from '../html.js';
import { card } from './card.js';
import { boardLine, scoreboards } from './parts.js';

const LINES = Object.freeze([
  { key: 'converted', part: 'break_points_won', whole: 'break_point_chances' },
  { key: 'saved', part: 'break_points_saved', whole: 'break_points_faced' },
]);

function line(ctx, key, { key: lineKey, part, whole }) {
  const own = ctx.report.statistics[key];
  return boardLine(ctx, { label: ctx.t.pressure[lineKey], part: own[part], whole: own[whole], filledClass: CLASS_OF[key] });
}

export function pressureSection(ctx) {
  return card({ id: 'pressure', title: ctx.t.pressureTitle, body: scoreboards(ctx, (key) => joined(LINES, (item) => line(ctx, key, item))) });
}
