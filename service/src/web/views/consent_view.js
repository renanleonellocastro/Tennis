// The ad preferences: what accepting means, and the two choices, which can be changed at any time.
import { band, buttonForm, hiddenField } from './html.js';
import { pageReply } from './layout.js';

export function consentPage(view) {
  const c = view.t.consent;
  const current = `<p><b>${c.current[view.adsChoice ?? 'none']}</b></p>`;
  const choice = (value, label, className) => buttonForm(view, { action: '/consent', label, className, fields: `${hiddenField('back', '/consent')}${hiddenField('choice', value)}` });
  const text = c.text.map((paragraph) => `<p>${paragraph}</p>`).join('');
  const body = `${text}${current}<div class="actions">${choice('denied', c.decline, '')}${choice('granted', c.accept, 'primary')}</div>`;
  return pageReply(view, { title: c.title, body: `${band(`<h1>${c.title}</h1>`, 'hero')}${band(`<section class="card">${body}</section>`, 'narrow')}` });
}
