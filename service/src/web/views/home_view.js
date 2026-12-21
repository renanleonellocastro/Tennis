// The first page of a visitor: what the service does, how to sign in, and the free viewer that needs no account.
import { band } from './html.js';
import { pageReply } from './layout.js';

const VIEWER_URL = 'https://renanleonellocastro.github.io/Tennis/';

function features(view) {
  const items = view.t.home.features.map(({ title, text }) => `<li class="card"><h2>${title}</h2><p>${text}</p></li>`);
  return `<ul class="features">${items.join('')}</ul>`;
}

export function homePage(view) {
  const h = view.t.home;
  const hero = `<h1>${h.title}</h1><p>${h.lead}</p><p class="actions"><a class="button primary-ball" href="/login">${h.signIn}</a>
<a class="button ghost-light" href="${VIEWER_URL}">${h.viewer}</a></p><p class="privacy">${h.privacy}</p>`;
  return pageReply(view, { title: h.title, body: `${band(hero, 'hero')}${band(features(view))}` });
}
