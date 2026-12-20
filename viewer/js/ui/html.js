// Text that goes into HTML is escaped here, so names typed by the person can never become markup.
const ENTITIES = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' });

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

/** Joins the parts made by a map, so templates read as markup. */
export function joined(items, render) {
  return items.map(render).join('');
}
