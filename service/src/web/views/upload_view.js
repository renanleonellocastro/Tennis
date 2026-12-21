// Saving matches: drop or choose the files Garmin Connect exports, name the opponent if you like, and send.
import { MAX_NAME_LENGTH } from '../../domain/person_fields.js';
import { hasHealthConsent } from '../../domain/terms.js';
import { band, escapeHtml, notice } from './html.js';
import { pageReply } from './layout.js';

function dropZone(view) {
  const u = view.t.upload;
  return `<label class="drop" data-drop for="files"><span class="drop-title">${u.dropTitle}</span><span class="small">${u.dropOr}</span>
<span class="button">${u.choose}</span><input id="files" name="files" type="file" multiple accept=".fit,.zip" required class="visually-hidden"></label>
<p id="chosen" class="small" aria-live="polite"></p>`;
}

function healthNote(view) {
  const u = view.t.upload;
  return `<p class="note">${hasHealthConsent(view.user) ? u.healthOn : u.healthOff}</p>`;
}

function howTo(view) {
  const steps = view.viewerTexts.howToSteps.map((step) => `<li>${step}</li>`).join('');
  return `<h2>${view.viewerTexts.howToTitle}</h2><ol class="steps">${steps}</ol><p class="small">${view.t.upload.resumed}</p>`;
}

export function uploadPage(view, { error = '', status = 200 } = {}) {
  const u = view.t.upload;
  const action = `/upload?csrf=${encodeURIComponent(view.csrfToken)}`;
  const opponent = `<label class="field" for="opponent">${u.opponentLabel}<input id="opponent" name="opponent" maxlength="${MAX_NAME_LENGTH}" autocomplete="off"></label><p class="small">${u.opponentHint}</p>`;
  const form = `<form method="post" action="${escapeHtml(action)}" enctype="multipart/form-data" class="column" data-upload data-busy="${u.busy}">
${dropZone(view)}${opponent}${healthNote(view)}<button type="submit" class="primary">${u.submit}</button></form>`;
  const body = `${band(`<h1>${u.title}</h1><p>${u.lead}</p>`, 'hero')}${band(`${notice(error, 'error')}${form}`, 'narrow')}${band(howTo(view), 'narrow')}`;
  return pageReply(view, { title: u.title, body, scripts: ['/static/js/upload_main.js'], status });
}

function linkList(view, ids, label) {
  const items = ids.map((id) => `<li><a href="/matches/${id}">${view.t.upload.open(id)}</a></li>`).join('');
  return ids.length === 0 ? '' : `<h2>${label(ids.length)}</h2><ul class="plain">${items}</ul>`;
}

function failureList(view, failures, describe) {
  const items = failures.map((failure) => `<li><b>${escapeHtml(failure.file)}</b>: ${escapeHtml(describe(failure))}</li>`).join('');
  return failures.length === 0 ? '' : `<h2>${view.t.upload.failed(failures.length)}</h2><ul class="plain">${items}</ul>`;
}

/** What happened to each file when there was more than one match or something failed. `describe` words a failure. */
export function uploadResultPage(view, outcome, describe) {
  const u = view.t.upload;
  const parts = [linkList(view, outcome.saved, u.saved), linkList(view, outcome.duplicates, u.duplicates), failureList(view, outcome.failures, describe)];
  const actions = `<p class="actions"><a class="button primary" href="/history">${view.t.nav.history}</a><a class="button" href="/upload">${u.another}</a></p>`;
  const status = outcome.saved.length + outcome.duplicates.length === 0 ? 422 : 200;
  return pageReply(view, { title: u.resultTitle, body: `${band(`<h1>${u.resultTitle}</h1>`, 'hero')}${band(`${parts.join('')}${actions}`, 'narrow')}`, status });
}
