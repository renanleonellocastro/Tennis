// The frame every part of the report shares: a card with a short title and, at most, one short line under it.
import { CLASS_OF } from '../context.js';

const WATCH_ICON =
  '<svg class="watch" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="1.5" width="8" height="4" rx="1.2"/><rect x="8" y="18.5" width="8" height="4" rx="1.2"/><circle cx="12" cy="12" r="7" fill="none" stroke-width="2.4"/><path d="M12 8.6V12l2.4 1.6" fill="none" stroke-width="2"/></svg>';

/** The section of a card. Options: a hint line, a wide card and the badge of the watch owner. */
export function card({ id, title, hint = '', body, isWide = false, badge = '' }) {
  const head = `<header class="ch"><h2>${title}</h2>${badge}</header>${hint ? `<p class="hint">${hint}</p>` : ''}`;
  return `<section class="card${isWide ? ' wide' : ''}" id="${id}">${head}${body}</section>`;
}

/** Tells that the data of a card come only from the watch of its owner, in the color of the owner. */
export function watchBadge({ t, names }) {
  return `<span class="badge ${CLASS_OF.me}">${WATCH_ICON}${t.watchOf(names.me)}</span>`;
}
