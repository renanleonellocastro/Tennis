// The pace of the match from the point log: how long each set lasted, the average and the longest game, and the
// time between points.
import { rhythmFacts } from '../../report/rhythm.js';
import { minutesAndSeconds } from '../format.js';
import { joined } from '../html.js';
import { card } from './card.js';
import { fact } from './parts.js';

function clock(seconds) {
  const { minutes, seconds: rest } = minutesAndSeconds(seconds);
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function setFacts({ t, format }, sets) {
  return joined(sets, (set) => fact(format.minutes(set.seconds), t.rhythmSet(set.number)));
}

export function rhythmSection(ctx) {
  const facts = rhythmFacts(ctx.report);
  if (facts === null) {
    return '';
  }
  const { t, format } = ctx;
  const longest = facts.longestGame;
  const games = fact(clock(facts.averageGame), t.rhythmAverageGame) + fact(clock(longest.durationSeconds), t.rhythmLongestGame({ set: longest.set, game: longest.game }));
  const between = facts.betweenPoints === null ? '' : fact(format.number(facts.betweenPoints), t.rhythmBetweenPoints);
  return card({ id: 'rhythm', title: t.rhythmTitle, hint: t.rhythmHint, body: `<div class="facts">${setFacts(ctx, facts.sets)}${games}${between}</div>` });
}

