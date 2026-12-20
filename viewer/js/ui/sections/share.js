// The share panel: what the link carries, the button that makes it and the field to copy it from.
import { escapeHtml } from '../html.js';

export function shareSection({ t, names }, link) {
  const field = link === null ? '' : `<div class="linkrow"><label class="visually-hidden" for="share-link">${t.linkLabel}</label><input id="share-link" type="text" readonly value="${escapeHtml(link)}"><button type="button" class="primary" data-action="copy-link">${t.copyButton}</button></div><p class="small" id="copy-status" role="status" aria-live="polite"></p>`;
  return `<section class="band alt" id="share"><div class="in"><h2>${t.shareTitle}</h2><p>${t.shareLead}</p><p class="warn">${t.shareWarning(names.me)}</p><button type="button" class="primary" data-action="share">${t.shareButton}</button>${field}</div></section>`;
}
