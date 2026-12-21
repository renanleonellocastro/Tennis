// The two languages of the service and how a page picks one: the choice saved in a cookie, else the first language
// of the browser the service has, else English (the rule of the web viewer).
import { LANGUAGES as VIEWER_LANGUAGES, otherLanguage, pickLanguage } from '../../../../viewer/js/i18n/languages.js';
import en from './en.js';
import pt from './pt.js';

export const TEXTS = Object.freeze({ en, pt });

function acceptedLanguages(header) {
  return (header ?? '').split(',').map((part) => part.split(';')[0].trim()).filter((tag) => tag !== '');
}

export function languageOf(saved, acceptLanguage) {
  return pickLanguage(saved, acceptedLanguages(acceptLanguage));
}

export function isLanguage(code) {
  return Object.hasOwn(TEXTS, code ?? '');
}

/** What every page needs of the language: the service texts, the viewer texts and the other language. */
export function languagePack(language) {
  return { language, t: TEXTS[language], viewerTexts: VIEWER_LANGUAGES[language], otherLanguage: otherLanguage(language) };
}
