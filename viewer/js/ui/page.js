// The report as one piece of HTML, made of its cards in reading order. Charts come later, sized to the screen.
import { courtSection } from './sections/court.js';
import { endingsSection } from './sections/endings.js';
import { gamesSection } from './sections/games.js';
import { heartSection } from './sections/heart.js';
import { matchHero, practiceHero } from './sections/hero.js';
import { momentumSection } from './sections/momentum.js';
import { practiceSection } from './sections/practice.js';
import { pressureSection } from './sections/pressure.js';
import { serveSection } from './sections/serve.js';

const MATCH_SECTIONS = Object.freeze([matchHero, serveSection, pressureSection, endingsSection, gamesSection, momentumSection, courtSection, heartSection]);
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
