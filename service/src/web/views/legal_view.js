// The privacy policy and the terms of use, in the language of the page, with the operator named by the settings.
import { TERMS_VERSION } from '../../domain/terms.js';
import { formatDate } from './format.js';
import { band, escapeHtml } from './html.js';
import { pageReply } from './layout.js';

function sections(items) {
  return items.map(({ title, paragraphs }) => `<section><h2>${title}</h2>${paragraphs.map((text) => `<p>${text}</p>`).join('')}</section>`).join('');
}

function legalPage(view, title, items) {
  const updated = `<p class="small">${view.t.legal.updated(formatDate(view, TERMS_VERSION))}</p>`;
  return pageReply(view, { title, body: `${band(`<h1>${title}</h1>${updated}`, 'hero')}${band(`<article class="legal card">${sections(items)}</article>`, 'narrow')}` });
}

function operatorOf(view) {
  return { name: escapeHtml(view.operator.name), email: escapeHtml(view.operator.email) };
}

export function privacyPage(view) {
  return legalPage(view, view.t.legal.privacyTitle, view.t.legal.privacy(operatorOf(view)));
}

export function termsPage(view) {
  return legalPage(view, view.t.legal.termsTitle, view.t.legal.terms(operatorOf(view)));
}
