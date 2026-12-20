// The first screen: what the page does, where to drop the file and how to get it from Garmin Connect.
import { escapeHtml, joined } from '../html.js';

export function errorBox(t, error) {
  if (error === null) {
    return '';
  }
  const text = t.errors[error.code];
  const message = typeof text === 'function' ? text(Object.fromEntries(Object.entries(error.details ?? {}).map(([key, value]) => [key, escapeHtml(value)]))) : text ?? t.errors.unexpected;
  return `<div class="error" role="alert"><h2>${t.errorTitle}</h2><p>${message}</p></div>`;
}

export function landingSection(t, { error, isBusy }) {
  const steps = joined(t.howToSteps, (step) => `<li>${step}</li>`);
  const status = isBusy ? `<p class="small" role="status">${t.reading}</p>` : '';
  const drop = `<label class="drop" data-drop tabindex="0" aria-label="${t.dropLabel}"><input type="file" id="file-input" accept=".fit,.zip" multiple class="visually-hidden" tabindex="-1"><span class="drop-title">${t.dropHere}</span><span class="small">${t.dropOr}</span><span class="button primary">${t.chooseFile}</span></label>`;
  return `<section class="band hero landing" id="landing"><div class="in solo"><div><h1>${t.landingTitle}</h1><p>${t.landingLead}</p>${drop}${status}${errorBox(t, error)}<p class="privacy">${t.privacyLocal}</p></div></div></section><section class="band"><div class="in"><h2>${t.howToTitle}</h2><ol class="steps">${steps}</ol><p class="small">${t.howToResumed}</p></div></section>`;
}
