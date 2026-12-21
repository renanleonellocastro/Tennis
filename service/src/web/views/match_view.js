// One saved match: the very report of the web viewer, rendered here from the saved snapshot, with the charts drawn
// in the browser by the viewer's own code. Around it: the opponent's name, and deleting the match.
import { MAX_NAME_LENGTH } from '../../domain/person_fields.js';
import { adSlot } from './ads.js';
import { band, csrfField, escapeHtml, notice } from './html.js';
import { pageReply } from './layout.js';

function renameForm(view, match) {
  const m = view.t.match;
  if (match.kind !== 'match') {
    return '';
  }
  return `<form method="post" action="/matches/${match.id}/opponent" class="inline-form">${csrfField(view)}
<label class="field" for="opponent">${m.opponentLabel}<input id="opponent" name="opponent" maxlength="${MAX_NAME_LENGTH}" value="${escapeHtml(match.opponent)}"></label>
<button type="submit">${m.rename}</button></form>`;
}

function deleteSection(view, match) {
  const m = view.t.match;
  const form = `<form method="post" action="/matches/${match.id}/delete">${csrfField(view)}<button type="submit" class="danger">${m.deleteButton}</button></form>`;
  return band(`<details class="card danger-zone"><summary>${m.deleteTitle}</summary><p>${m.deleteText}</p>${form}</details>`);
}

/** The data the charts need, inside a JSON script block that the browser never runs; `<` is escaped. */
function dataBlock(data) {
  return `<script type="application/json" id="report-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export function matchPage(view, { match, reportHtml, data, flash = '' }) {
  const m = view.t.match;
  const healthNote = match.hasHealthData ? '' : `<p class="note">${m.noHealth}</p>`;
  const toolbar = `<p><a href="/history">${m.back}</a></p>${notice(flash)}${renameForm(view, match)}${healthNote}`;
  const body = `<div class="band tight"><div class="in column">${toolbar}</div></div><div id="report">${reportHtml}</div>${adSlot(view)}${deleteSection(view, match)}${dataBlock(data)}`;
  return pageReply(view, { title: m.title, body, scripts: ['/static/js/report_main.js'], hasAds: true });
}
