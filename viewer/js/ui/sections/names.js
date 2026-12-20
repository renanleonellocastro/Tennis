// The two name fields. They live outside the report, so typing never loses the focus when the report redraws.
import { escapeHtml, joined } from '../html.js';

export function namesSection(t, names, isMatch) {
  const count = isMatch ? 2 : 1;
  const fields = joined(t.defaultNames.slice(0, count), (fallback, index) =>
    `<label class="field"><span>${t.nameLabel(index)}</span><input type="text" id="name-${index}" data-name="${index}" maxlength="24" autocomplete="off" placeholder="${escapeHtml(fallback)}" value="${escapeHtml(names[index] ?? '')}"></label>`);
  return `<div class="in names"><h2 class="visually-hidden">${t.namesTitle}</h2>${fields}<button type="button" class="ghost" data-action="open-another">${t.openAnother}</button></div>`;
}
