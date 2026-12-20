// The report as one piece of HTML, made of its sections in reading order. Charts come later, sized to the screen.
import { compareSection } from './sections/compare.js';
import { courtSection } from './sections/court.js';
import { gamesSection } from './sections/games.js';
import { heartSection } from './sections/heart.js';
import { matchHero, practiceHero } from './sections/hero.js';
import { momentumSection } from './sections/momentum.js';
import { originSection } from './sections/origin.js';
import { practiceSection } from './sections/practice.js';
import { verdictSection } from './sections/verdicts.js';

const MATCH_SECTIONS = Object.freeze([matchHero, verdictSection, compareSection, originSection, gamesSection, momentumSection, heartSection, courtSection]);
const PRACTICE_SECTIONS = Object.freeze([practiceHero, practiceSection, heartSection, courtSection]);
// A match saved before its first point has nothing to compare: only the activity is shown.
const EMPTY_MATCH_SECTIONS = Object.freeze([matchHero, heartSection, courtSection]);

function sectionsOf(report) {
  if (report.kind === 'practice') {
    return PRACTICE_SECTIONS;
  }
  return report.points.length === 0 ? EMPTY_MATCH_SECTIONS : MATCH_SECTIONS;
}

export function reportHtml(ctx) {
  return sectionsOf(ctx.report).map((section) => section(ctx)).join('');
}
