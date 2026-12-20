// The report as one piece of HTML, made of its cards in reading order. Charts come later, sized to the screen.
import { clutchSection } from './sections/clutch.js';
import { courtSection } from './sections/court.js';
import { endingsSection } from './sections/endings.js';
import { errorsBySetSection, errorsRoleSection } from './sections/errors.js';
import { gamesSection } from './sections/games.js';
import { heartSection } from './sections/heart.js';
import { heartPointsSection } from './sections/heart_points.js';
import { matchHero, practiceHero } from './sections/hero.js';
import { momentumSection } from './sections/momentum.js';
import { movementSection, rolesSection } from './sections/movement.js';
import { pointsSection } from './sections/points.js';
import { practiceSection } from './sections/practice.js';
import { pressureSection } from './sections/pressure.js';
import { rhythmSection } from './sections/rhythm.js';
import { runsSection } from './sections/runs.js';
import { returnSection, secondServeSection } from './sections/second_serve.js';
import { serveSection } from './sections/serve.js';
import { loveSection, turnsSection } from './sections/turns.js';

// From the result and what decided it down to the details of the watch owner: who won more points and where, the
// serve, the second serve and the return, the big points, how points ended, the course of the games and runs, the
// pace, then the watch data.
const MATCH_SECTIONS = Object.freeze([
  matchHero, pointsSection, serveSection, secondServeSection, returnSection, pressureSection, clutchSection,
  endingsSection, errorsRoleSection, gamesSection, turnsSection, loveSection, runsSection, momentumSection,
  errorsBySetSection, rhythmSection, courtSection, rolesSection, movementSection, heartSection, heartPointsSection,
]);
const PRACTICE_SECTIONS = Object.freeze([practiceHero, practiceSection, courtSection, heartSection]);
// A match saved before its first point has nothing to compare: only the activity is shown.
const EMPTY_MATCH_SECTIONS = Object.freeze([matchHero, courtSection, heartSection]);

function sectionsOf(report) {
  if (report.kind === 'practice') {
    return PRACTICE_SECTIONS;
  }
  return report.points.length === 0 ? EMPTY_MATCH_SECTIONS : MATCH_SECTIONS;
}

export function reportHtml(ctx) {
  return `<div class="cards">${sectionsOf(ctx.report).map((section) => section(ctx)).join('')}</div>`;
}
