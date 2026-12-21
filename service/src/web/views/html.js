// Small pieces every page uses. Text from people (names, emails) is always escaped before it becomes markup.
import { escapeHtml } from '../../../../viewer/js/ui/html.js';

export { escapeHtml } from '../../../../viewer/js/ui/html.js';

export function csrfField(view) {
  return `<input type="hidden" name="csrf" value="${escapeHtml(view.csrfToken)}">`;
}

/** A form that posts to `action` with only a button, for actions such as signing out. */
export function buttonForm(view, { action, label, className = '', fields = '' }) {
  return `<form method="post" action="${escapeHtml(action)}">${csrfField(view)}${fields}<button type="submit" class="${className}">${label}</button></form>`;
}

export function hiddenField(name, value) {
  return `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`;
}

export function band(content, className = '') {
  return `<section class="band ${className}"><div class="in">${content}</div></section>`;
}

export function notice(text, kind = 'info') {
  return text ? `<p class="notice ${kind}" role="status">${escapeHtml(text)}</p>` : '';
}
