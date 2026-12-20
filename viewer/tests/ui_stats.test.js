// The statistic cards: what each one draws and when it stays out because the match does not support it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeContext } from '../js/ui/context.js';
import { reportHtml } from '../js/ui/page.js';
import { clutchSection } from '../js/ui/sections/clutch.js';
import { errorsBySetSection, errorsRoleSection } from '../js/ui/sections/errors.js';
import { heartPointsSection } from '../js/ui/sections/heart_points.js';
import { movementSection, rolesSection } from '../js/ui/sections/movement.js';
import { pointsSection } from '../js/ui/sections/points.js';
import { rhythmSection } from '../js/ui/sections/rhythm.js';
import { runsSection } from '../js/ui/sections/runs.js';
import { loveSection, turnsSection } from '../js/ui/sections/turns.js';
import { fixtureReport } from './helpers/reports.js';

function context(report, language = 'en') {
  return makeContext({ report, language, names: ['Ana', 'Bia'], });
}

function simple(report) {
  return { ...report, setup: { ...report.setup, isDetailed: false } };
}

test('points won put a ball on the other end for each point, on serve near the net and on return deep', () => {
  const ctx = context(fixtureReport('full_match'));
  const html = pointsSection(ctx);
  const { me, opponent } = ctx.report.statistics;
  assert.equal([...html.matchAll(/class="ball (me|opp) (serve|return)"/g)].length, me.points_won + opponent.points_won);
  assert.match(html, /a ball for each point won\. Ana: \d+ on serve and \d+ on return/);
  assert.match(html, /On return/);
});

test('the big points name the point at 40-40 after the scoring of the match', () => {
  const report = fixtureReport('detailed_match');
  assert.match(clutchSection(context(report)), /Deciding point/);
  const advantage = { ...report, setup: { ...report.setup, isNoAdvantage: false } };
  assert.match(clutchSection(context(advantage, 'pt')), /Em iguais/);
  assert.equal(clutchSection(context({ ...report, points: [], games: [] })), '');
});

test('errors need the detailed level and errors marked, and errors by set need two sets', () => {
  const report = fixtureReport('detailed_match');
  assert.equal(errorsRoleSection(context(fixtureReport('full_match'))), '');
  assert.match(errorsRoleSection(context(report)), /Serving/);
  assert.match(errorsBySetSection(context(report)), /class="df"|class="out"|class="net"/);
  assert.equal(errorsRoleSection(context(simple(report))), '');
  assert.equal(errorsBySetSection(context(simple(report))), '');
  const oneSet = { ...report, points: report.points.filter((item) => item.set === 1) };
  assert.equal(errorsBySetSection(context(oneSet)), '');
});

test('turnarounds and love games show only what happened', () => {
  const report = fixtureReport('full_match');
  assert.match(turnsSection(context(report)), /Won from 0-30 or worse/);
  assert.match(loveSection(context(report, 'pt')), /Saque a zero/);
  const empty = { ...report, games: [] };
  assert.equal(turnsSection(context(empty)), '');
  assert.equal(loveSection(context(empty)), '');
});

test('runs show points as balls and games as tiles, and stay out before the first point', () => {
  const report = fixtureReport('full_match');
  const html = runsSection(context(report));
  assert.match(html, /Points in a row/);
  assert.match(html, /class="held me"/);
  assert.equal(runsSection(context({ ...report, points: [] })), '');
  const neverWon = { ...report, games: report.games.map((game) => ({ ...game, winner: 'opponent' })) };
  assert.ok(!runsSection(context(neverWon)).includes('class="held me"'));
});

test('the pace tells each set, the average and the longest game and the time between points', () => {
  const report = fixtureReport('full_match');
  const html = rhythmSection(context(report));
  assert.match(html, /min in set 1/);
  assert.match(html, /longest game, set \d+ game \d+/);
  assert.match(html, /\d+:\d\d/);
  const unknownPace = { ...report, statistics: { ...report.statistics, average_seconds_between_points: null } };
  assert.ok(!rhythmSection(context(unknownPace)).includes('between points'));
  assert.equal(rhythmSection(context({ ...report, games: [] })), '');
});

test('position and movement come from the watch and need its GPS and steps', () => {
  const report = fixtureReport('full_match');
  const roles = rolesSection(context(report));
  assert.match(roles, /class="sketch half"/);
  assert.match(roles, /class="badge me"/);
  assert.match(roles, /on the other half/);
  assert.match(movementSection(context(report)), /steps per game/);
  assert.equal(rolesSection(context({ ...report, track: [] })), '');
  assert.equal(movementSection(context({ ...report, sets: [] })), '');
});

test('heart rate on the points compares the sides and names the game of the peak', () => {
  const report = fixtureReport('detailed_match');
  const html = heartPointsSection(context(report, 'pt'));
  assert.match(html, /Ganhou ou perdeu/);
  assert.match(html, /pico em bpm, set \d+ game \d+/);
  const afterGames = { ...report, heart: [{ time: 1e9, rate: 200 }] };
  assert.match(heartPointsSection(context(afterGames)), /200<\/b><span>peak bpm<\/span>/);
  assert.equal(heartPointsSection(context({ ...report, heart: [] })), '');
  assert.equal(heartPointsSection(context(fixtureReport('full_match'))), '');
});

test('the momentum card tells the share of points each player was ahead', () => {
  assert.match(reportHtml(context(fixtureReport('full_match'))), /\d+%<\/b><span>of the points ahead, Ana/);
});
