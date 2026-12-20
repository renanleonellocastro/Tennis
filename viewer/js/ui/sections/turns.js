// How games turned: games won from two points down and games lost from 40-15 or better, then the games won
// without losing a point. Each is a small scoreboard, shown only when it happened in the match.
import { gameTurns, loveGames } from '../../report/game_story.js';
import { CLASS_OF, PLAYER_KEYS } from '../context.js';
import { joined } from '../html.js';
import { card } from './card.js';
import { boardLine, scoreboards } from './parts.js';

// The class of the filled balls: the color of the player for what went well, amber for what slipped away.
const TURN_LINES = Object.freeze([{ key: 'comebacks', isSlip: false }, { key: 'leadsLost', isSlip: true }]);
const LOVE_LINES = Object.freeze([{ key: 'holds', isSlip: false }, { key: 'breaks', isSlip: false }]);

function hasAny(facts, lines, field) {
  return PLAYER_KEYS.some((key) => lines.some((line) => facts[key][line.key][field] > 0));
}

function boards(ctx, facts, lines, texts) {
  const lineOf = (key, { key: lineKey, isSlip }) => {
    const { count, of } = facts[key][lineKey];
    return boardLine(ctx, { label: texts[lineKey], part: count, whole: of, filledClass: isSlip ? 'slip' : CLASS_OF[key] });
  };
  return scoreboards(ctx, (key) => joined(lines, (line) => lineOf(key, line)));
}

function factsOf(report, read) {
  return Object.fromEntries(PLAYER_KEYS.map((key) => [key, read(report, key)]));
}

export function turnsSection(ctx) {
  const facts = factsOf(ctx.report, gameTurns);
  if (!hasAny(facts, TURN_LINES, 'of')) {
    return '';
  }
  return card({ id: 'turns', title: ctx.t.turnsTitle, body: boards(ctx, facts, TURN_LINES, ctx.t.turns) });
}

/** Shown only when someone won a game at love: a card of zeros says nothing. */
export function loveSection(ctx) {
  const facts = factsOf(ctx.report, loveGames);
  if (!hasAny(facts, LOVE_LINES, 'count')) {
    return '';
  }
  return card({ id: 'love', title: ctx.t.loveTitle, body: boards(ctx, facts, LOVE_LINES, ctx.t.love) });
}
