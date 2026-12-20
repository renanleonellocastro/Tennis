// The languages of the page and how the first one is picked: the last choice of the person, else the first
// language of the browser that the page has, else English.
import en from './en.js';
import pt from './pt.js';

export const LANGUAGES = Object.freeze({ en, pt });
export const DEFAULT_LANGUAGE = 'en';

function baseOf(tag) {
  return tag.toLowerCase().split('-')[0];
}

export function pickLanguage(stored, preferred) {
  if (Object.hasOwn(LANGUAGES, stored ?? '')) {
    return stored;
  }
  return preferred.map(baseOf).find((base) => Object.hasOwn(LANGUAGES, base)) ?? DEFAULT_LANGUAGE;
}

export function otherLanguage(language) {
  return language === 'en' ? 'pt' : 'en';
}
