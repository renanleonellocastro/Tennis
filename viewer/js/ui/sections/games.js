// Game by game: one tile for each game, in the color of its winner, with a dot on the side of the server.
import { minutesAndSeconds } from '../format.js';
import { CLASS_OF } from '../context.js';
import { escapeHtml, joined } from '../html.js';
import { card } from './card.js';

function pointsOf(report, game) {
  const played = report.points.filter((point) => point.set === game.set && point.game === game.game && point.winner !== null);
  const mine = played.filter((point) => point.winner === 'me').length;
  return { mine, theirs: played.length - mine };
}

function details(ctx, game) {
  const { t, names } = ctx;
  const { mine, theirs } = pointsOf(ctx.report, game);
  const duration = t.durationText(minutesAndSeconds(game.durationSeconds));
  const isBreak = game.winner !== game.server && !game.isTieBreak;
  return t.gameDetails({ set: game.set, game: game.game, server: names[game.server], winner: names[game.winner], isBreak, me: names.me, mine, opponent: names.opponent, theirs, duration });
}

/** The name of a tile is the whole sentence, read out instead of the letter and marks that show it. */
function tile(ctx, game) {
  const { t, names, raw } = ctx;
  const isBreak = game.winner !== game.server && !game.isTieBreak;
  const label = t.gameLabel({ set: game.set, game: game.game, server: names[game.server], winner: names[game.winner], isBreak });
  const mark = game.isTieBreak ? `<em>${t.tieBreakMark}</em>` : isBreak ? `<em>${t.breakMark}</em>` : '';
  const initial = escapeHtml(Array.from(raw[game.winner])[0] ?? '');
  const visible = `<span aria-hidden="true">${initial}<span class="srv ${CLASS_OF[game.server]}"></span>${mark}</span>`;
  return `<button type="button" class="tile ${CLASS_OF[game.winner]}${isBreak ? ' brk' : ''}" data-tip="${escapeHtml(details(ctx, game))}"><span class="visually-hidden">${label}</span>${visible}</button>`;
}

/** The games of each set, including the set that was still open when the match stopped. */
function setRows(ctx) {
  const numbers = [...new Set(ctx.report.games.map((game) => game.set))];
  return joined(numbers, (number) => setRow(ctx, number));
}

function setRow(ctx, number) {
  const { t, names, report } = ctx;
  const games = report.games.filter((game) => game.set === number);
  const won = (key) => games.filter((game) => game.winner === key).length;
  const label = t.setRowLabel({ number, me: names.me, mine: won('me'), opponent: names.opponent, theirs: won('opponent') });
  return `<div class="setrow"><div class="lab">${label}</div><div class="tiles">${joined(games, (game) => tile(ctx, game))}</div></div>`;
}

/** A key drawn with the same marks as the tiles, instead of a sentence. */
function legend({ t }) {
  return `<div class="keys" aria-hidden="true"><span><b class="srv-key"></b>${t.keyServer}</span><span><b class="brk-key"></b>${t.keyBreak}</span></div>`;
}

export function gamesSection(ctx) {
  if (ctx.report.games.length === 0) {
    return '';
  }
  return card({ id: 'games', title: ctx.t.gamesTitle, body: `<div class="games chart" data-tips>${setRows(ctx)}</div>${legend(ctx)}` });
}
