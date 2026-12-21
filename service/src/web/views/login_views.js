// Signing in by email: the form, the page that says the link was sent, the confirmation the link opens, and the
// page of a link that expired or was used already.
import { band, csrfField, escapeHtml, hiddenField, notice } from './html.js';
import { pageReply } from './layout.js';

export function loginPage(view, { error = '', email = '', status = 200 } = {}) {
  const l = view.t.login;
  const form = `<form method="post" action="/login" class="column">${csrfField(view)}
<label class="field" for="email">${l.emailLabel}<input id="email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(email)}"></label>
<button type="submit" class="primary-ball">${l.send}</button></form>`;
  const body = `<h1>${l.title}</h1><p>${l.lead}</p>${notice(error, 'error')}${form}<p class="privacy">${l.noPassword}</p>`;
  return pageReply(view, { title: l.title, body: band(body, 'hero narrow'), status });
}

export function loginSentPage(view, email) {
  const l = view.t.login;
  const body = `<h1>${l.sentTitle}</h1><p>${l.sentText(escapeHtml(email))}</p><p class="privacy">${l.sentHint}</p>`;
  return pageReply(view, { title: l.sentTitle, body: band(body, 'hero narrow') });
}

/** Opening the link only shows this button, so a mail scanner that follows links never uses the link up. */
export function verifyPage(view, token) {
  const l = view.t.login;
  const form = `<form method="post" action="/login/verify">${csrfField(view)}${hiddenField('token', token)}<button type="submit" class="primary-ball">${l.verifyButton}</button></form>`;
  return pageReply(view, { title: l.verifyTitle, body: band(`<h1>${l.verifyTitle}</h1><p>${l.verifyText}</p>${form}`, 'hero narrow') });
}

export function invalidLinkPage(view) {
  const l = view.t.login;
  const body = `<h1>${l.invalidTitle}</h1><p>${l.invalidText}</p><p><a class="button primary-ball" href="/login">${l.again}</a></p>`;
  return pageReply(view, { title: l.invalidTitle, body: band(body, 'hero narrow'), status: 400 });
}
