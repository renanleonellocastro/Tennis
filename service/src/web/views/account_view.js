// The account: name, the health data consent, the export of everything kept, signing out and deleting it all.
import { hasHealthConsent } from '../../domain/terms.js';
import { MAX_NAME_LENGTH } from '../../domain/person_fields.js';
import { formatDate } from './format.js';
import { band, buttonForm, csrfField, escapeHtml, notice } from './html.js';
import { pageReply } from './layout.js';

function profileCard(view) {
  const a = view.t.account;
  const name = `<label class="field" for="name">${a.nameLabel}<input id="name" name="name" required maxlength="${MAX_NAME_LENGTH}" value="${escapeHtml(view.user.displayName)}"></label>`;
  return `<section class="card"><h2>${a.profileTitle}</h2><p>${a.emailLabel}: <b>${escapeHtml(view.user.email)}</b></p>
<form method="post" action="/account/name" class="column">${csrfField(view)}${name}<button type="submit">${a.save}</button></form></section>`;
}

function healthCard(view) {
  const a = view.t.account;
  if (hasHealthConsent(view.user)) {
    const withdraw = buttonForm(view, { action: '/account/health/withdraw', label: a.withdraw, className: 'danger' });
    return `<section class="card"><h2>${a.healthTitle}</h2><p>${a.healthOn(formatDate(view, view.user.healthConsentAt))}</p><p class="warn">${a.withdrawWarning}</p>${withdraw}</section>`;
  }
  const grant = buttonForm(view, { action: '/account/health/grant', label: a.grant, className: 'primary' });
  return `<section class="card"><h2>${a.healthTitle}</h2><p>${a.healthOff}</p><p class="small">${a.grantNote}</p>${grant}</section>`;
}

function dataCard(view) {
  const a = view.t.account;
  const signOut = buttonForm(view, { action: '/logout', label: a.signOut });
  return `<section class="card"><h2>${a.dataTitle}</h2><p>${a.dataText}</p><p class="actions"><a class="button" href="/account/export" download>${a.export}</a></p>
<h2>${a.signOutTitle}</h2>${signOut}</section>`;
}

function deleteCard(view) {
  const a = view.t.account;
  const confirm = `<label class="check"><input type="checkbox" name="confirm" value="yes" required><span>${a.deleteConfirm}</span></label>`;
  const form = `<form method="post" action="/account/delete" class="column">${csrfField(view)}${confirm}<button type="submit" class="danger">${a.deleteButton}</button></form>`;
  return `<details class="card danger-zone"><summary>${a.deleteTitle}</summary><p>${a.deleteText}</p>${form}</details>`;
}

export function accountPage(view, { flash = '', error = '', status = 200 } = {}) {
  const a = view.t.account;
  const cards = `${notice(flash)}${notice(error, 'error')}<div class="cards">${profileCard(view)}${healthCard(view)}${dataCard(view)}</div>${deleteCard(view)}`;
  return pageReply(view, { title: a.title, body: `${band(`<h1>${a.title}</h1>`, 'hero')}${band(cards)}`, status });
}

export function goodbyePage(view) {
  const a = view.t.account;
  return pageReply(view, { title: a.goodbyeTitle, body: band(`<h1>${a.goodbyeTitle}</h1><p>${a.goodbyeText}</p><p><a class="button primary-ball" href="/">${view.t.brand}</a></p>`, 'hero narrow') });
}
