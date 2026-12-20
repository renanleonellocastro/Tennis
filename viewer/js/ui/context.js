// What every part of the page needs to write itself: the texts, the formats, the report and the names.
import { LANGUAGES } from '../i18n/languages.js';
import { createFormat } from './format.js';
import { escapeHtml } from './html.js';

export const PLAYER_KEYS = Object.freeze(['me', 'opponent']);
export const CLASS_OF = Object.freeze({ me: 'me', opponent: 'opp' });

/** A name left empty takes the default of the language. */
function namesOf(names, defaults) {
  return Object.fromEntries(PLAYER_KEYS.map((key, index) => [key, names[index]?.trim() || defaults[index]]));
}

export function makeContext({ report, language, names, courtMode }) {
  const t = LANGUAGES[language];
  const raw = namesOf(names, t.defaultNames);
  const escaped = Object.fromEntries(PLAYER_KEYS.map((key) => [key, escapeHtml(raw[key])]));
  return Object.freeze({ t, format: createFormat(t.locale), report, raw, names: escaped, courtMode });
}

export function otherKey(key) {
  return key === 'me' ? 'opponent' : 'me';
}
