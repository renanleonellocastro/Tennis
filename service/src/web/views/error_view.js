// The page of an error: what happened in plain words and a way back. Every HttpError of the service has a status
// and a code with words in both languages (a test checks it).
import { band } from './html.js';
import { pageReply } from './layout.js';

export function errorPage(view, error) {
  const e = view.t.errorPages;
  const title = e.titles[error.status];
  const text = view.t.errors[error.code];
  const body = `<h1>${title}</h1><p>${text}</p><p><a class="button primary-ball" href="/">${e.home}</a></p>`;
  return pageReply(view, { title, body: band(body, 'hero narrow'), status: error.status });
}
