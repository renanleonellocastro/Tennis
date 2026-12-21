// The frame of every page: head, top bar with the navigation, the ad choice banner, and the footer.
import { adLoaderTags, adsActive } from './ads.js';
import { htmlReply } from '../../http/reply.js';
import { buttonForm, escapeHtml, hiddenField } from './html.js';

const SOURCE_URL = 'https://github.com/renanleonellocastro/Tennis';
const VIEWER_URL = 'https://renanleonellocastro.github.io/Tennis/';
const NAV = Object.freeze([['/history', 'history'], ['/upload', 'upload'], ['/account', 'account']]);

function head(view, title, scripts, loader) {
  const scriptTags = scripts.map((src) => `<script type="module" src="${src}"></script>`).join('');
  return `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · ${view.t.brand}</title><meta name="description" content="${view.t.home.lead}"><link rel="icon" href="data:,">
<link rel="stylesheet" href="/viewer/css/viewer.css"><link rel="stylesheet" href="/static/css/service.css">
<script type="module" src="/static/js/chrome_main.js"></script>${scriptTags}${loader}</head>`;
}

function languageLink(view) {
  const target = `/language?to=${view.otherLanguage}&back=${encodeURIComponent(view.currentPath)}`;
  return `<a class="button" href="${escapeHtml(target)}" lang="${view.otherLanguage}" aria-label="${view.t.switchLanguageLabel}">${view.t.switchLanguage}</a>`;
}

function topbar(view) {
  const theme = `<button type="button" id="theme-button" data-light="${view.t.themeLight}" data-dark="${view.t.themeDark}">${view.t.themeDark}</button>`;
  return `<header class="topbar"><a class="brand" href="/"><i aria-hidden="true"></i>${view.t.brand}</a>
<div class="tools">${languageLink(view)}${theme}</div></header>${navigation(view)}`;
}

function navigation(view) {
  if (!view.isMember) {
    return '';
  }
  const links = NAV.map(([href, key]) => `<a href="${href}"${view.currentPath.startsWith(href) ? ' aria-current="page"' : ''}>${view.t.nav[key]}</a>`);
  return `<nav class="tabs" aria-label="${view.t.nav.label}">${links.join('')}</nav>`;
}

function consentBanner(view) {
  if (view.ads === null || view.adsChoice !== null) {
    return '';
  }
  const back = hiddenField('back', view.currentPath);
  const choice = (value, label, className) => buttonForm(view, { action: '/consent', label, className, fields: `${back}${hiddenField('choice', value)}` });
  return `<aside class="consent" aria-label="${view.t.consent.title}"><p>${view.t.consent.banner}</p>
<div class="actions">${choice('denied', view.t.consent.decline, 'ghost')}${choice('granted', view.t.consent.accept, 'primary')}</div></aside>`;
}

function footer(view) {
  const f = view.t.footer;
  const adsLink = view.ads === null ? '' : `<a href="/consent">${f.ads}</a>`;
  return `<footer class="band alt" id="footer"><div class="in"><p>${f.note}</p><p class="links"><a href="/privacy">${f.privacy}</a>
<a href="/terms">${f.terms}</a>${adsLink}<a href="${VIEWER_URL}">${f.viewer}</a><a href="${SOURCE_URL}">${f.source}</a></p></div></footer>`;
}

function documentHtml(view, { title, body, scripts, loader }) {
  return `<!DOCTYPE html><html lang="${view.t.htmlLang}">${head(view, title, scripts, loader)}
<body><a class="skip" href="#main">${view.t.skip}</a>${topbar(view)}<main id="main" tabindex="-1">${body}</main>
${consentBanner(view)}${footer(view)}<div class="tip" id="tip" role="tooltip" hidden></div></body></html>`;
}

/** The answer with the whole page. Only a page with an ad slot loads the ad network, and only after consent. */
export function pageReply(view, { title, body, scripts = [], hasAds = false, status = 200 }) {
  const loadsAds = hasAds && adsActive(view);
  const loader = loadsAds ? adLoaderTags(view) : '';
  return htmlReply(documentHtml(view, { title, body, scripts, loader }), { status, loadsAds });
}
