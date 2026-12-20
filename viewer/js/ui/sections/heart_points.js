// The heart rate of the watch owner on the points, from the watch only: points won against points lost, serving
// against returning, pressure points against the others, and the peak with the game it came in.
import { heartPeak, heartSplits } from '../../report/heart.js';
import { CLASS_OF } from '../context.js';
import { joined } from '../html.js';
import { card, watchBadge } from './card.js';
import { fact } from './parts.js';

// The color of each side: the owner and the other player for who won the point, none for the other splits.
const SIDE_CLASSES = Object.freeze({ result: [CLASS_OF.me, CLASS_OF.opponent], role: ['', ''], pressure: ['', ''] });

function splitRow({ t }, split) {
  const texts = t.heartSplits[split.key];
  const sides = joined(split.values, (value, index) => fact(value, texts.sides[index], SIDE_CLASSES[split.key][index]));
  return `<div class="vs"><span class="lab">${texts.title}</span><div class="facts">${sides}</div></div>`;
}

function peakFact({ t }, peak) {
  const where = peak.game === null ? null : { set: peak.game.set, game: peak.game.game };
  return `<div class="facts">${fact(peak.rate, t.heartPeak(where))}</div>`;
}

export function heartPointsSection(ctx) {
  const { report, t } = ctx;
  const splits = heartSplits(report);
  if (splits.length === 0 || report.heart.length === 0) {
    return '';
  }
  const body = peakFact(ctx, heartPeak(report)) + joined(splits, (split) => splitRow(ctx, split));
  return card({ id: 'heart-points', title: t.heartPointsTitle, hint: t.heartPointsHint, badge: watchBadge(ctx), body });
}
