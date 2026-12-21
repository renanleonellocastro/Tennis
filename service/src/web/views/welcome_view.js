// The first visit after signing in: the name, the terms (required) and, apart from them, the optional consent to
// keep heart rate and GPS. The consent box starts unticked.
import { band, csrfField, escapeHtml, notice } from './html.js';
import { MAX_NAME_LENGTH } from '../../domain/person_fields.js';
import { pageReply } from './layout.js';

function termsFieldset(view) {
  const w = view.t.welcome;
  return `<fieldset class="card"><legend>${w.termsTitle}</legend><label class="check"><input type="checkbox" name="terms" value="yes" required>
<span>${w.termsLabel}</span></label></fieldset>`;
}

function healthFieldset(view) {
  const w = view.t.welcome;
  const paragraphs = w.healthText.map((text) => `<p>${text}</p>`).join('');
  return `<fieldset class="card"><legend>${w.healthTitle}</legend>${paragraphs}<label class="check"><input type="checkbox" name="health" value="yes">
<span>${w.healthLabel}</span></label><p class="small">${w.healthNote}</p></fieldset>`;
}

export function welcomePage(view, { error = '', name = '', status = 200 } = {}) {
  const w = view.t.welcome;
  const nameField = `<label class="field" for="name">${w.nameLabel}<input id="name" name="name" required maxlength="${MAX_NAME_LENGTH}" autocomplete="nickname" value="${escapeHtml(name)}"></label><p class="small">${w.nameHint}</p>`;
  const form = `<form method="post" action="/welcome" class="column">${csrfField(view)}${nameField}${termsFieldset(view)}${healthFieldset(view)}<button type="submit" class="primary">${w.submit}</button></form>`;
  const body = `${band(`<h1>${w.title}</h1><p>${w.lead}</p>`, 'hero')}${band(`${notice(error, 'error')}${form}`, 'narrow')}`;
  return pageReply(view, { title: w.title, body, status });
}
