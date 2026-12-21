// The email with the sign in link: an HTML version in the colors of the site and the plain text version beside it,
// for mail apps that show text only. Mail apps ignore most CSS, so the markup is tables with inline styles, one
// column of at most 600 px, and a style block only for the dark colors. The images come from the site itself; the
// email loads nothing else and tracks nothing.
import { escapeHtml } from '../views/html.js';

const SOURCE_URL = 'https://github.com/renanleonellocastro/Tennis';
const FONT = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TITLE_FONT = "'Barlow Condensed','Arial Narrow',Arial,sans-serif";
const COLORS = Object.freeze({ page: '#eef2ef', card: '#ffffff', ink: '#13202b', mute: '#53636f', line: '#e1e7e3', band: '#0f2f52', link: '#1b5fd0', ball: '#d6f03a', board: '#0b1a2a' });

// Dark colors for the mail apps that follow the dark mode of the system; the others keep the light ones.
const DARK_STYLE = `:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme:dark){.page{background:#0a1118!important}.card{background:#131d27!important}
.ink{color:#e9eff4!important}.mute{color:#9fb1bf!important}.link{color:#6fadff!important}.rule{border-color:#233240!important}}
@media (max-width:480px){.card{padding:24px 20px 28px!important}}
[data-ogsc] .ink{color:#e9eff4!important}[data-ogsc] .mute{color:#9fb1bf!important}[data-ogsc] .link{color:#6fadff!important}`;

function head(email, language) {
  return `<!DOCTYPE html><html lang="${escapeHtml(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark"><title>${escapeHtml(email.subject)}</title><style>${DARK_STYLE}</style></head>`;
}

/** The line a mail app shows after the subject in the list of messages; the spaces stop it from adding body text. */
function preheader(email) {
  const filler = '&#847;&zwnj;&nbsp;'.repeat(40);
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(email.preheader)}${filler}</div>`;
}

function banner(baseUrl, language) {
  const site = escapeHtml(baseUrl);
  const image = `<img src="${site}/static/email/banner-${escapeHtml(language)}.png" width="600" height="200" alt="Tennis Stats" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#ffffff;font:600 28px ${TITLE_FONT}">`;
  return `<tr><td style="background:${COLORS.band};border-radius:16px 16px 0 0;overflow:hidden"><a href="${site}/" style="display:block;color:#ffffff;text-decoration:none">${image}</a></td></tr>`;
}

function button(email, link) {
  const style = `display:inline-block;padding:16px 44px;font:700 18px ${FONT};color:${COLORS.board};text-decoration:none;border-radius:12px`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 12px"><tr>
<td align="center" bgcolor="${COLORS.ball}" style="background:${COLORS.ball};border-radius:12px"><a href="${escapeHtml(link)}" style="${style}">${escapeHtml(email.button)}</a></td></tr></table>`;
}

function paragraph(text, { size = 16, kind = 'ink', margin = '0 0 16px' } = {}) {
  return `<p class="${kind}" style="margin:${margin};font:400 ${size}px/1.55 ${FONT};color:${COLORS[kind]}">${text}</p>`;
}

function fallback(email, link) {
  const safe = escapeHtml(link);
  const anchor = `<a class="link" href="${safe}" style="color:${COLORS.link};word-break:break-all">${safe}</a>`;
  return `${paragraph(escapeHtml(email.fallback), { size: 14, kind: 'mute', margin: '0 0 4px' })}${paragraph(anchor, { size: 14 })}`;
}

function content(email, link) {
  const title = `<h1 class="ink" style="margin:0 0 12px;font:600 34px/1.1 ${TITLE_FONT};color:${COLORS.ink}">${escapeHtml(email.title)}</h1>`;
  const validity = paragraph(`<b>${escapeHtml(email.validity)}</b>`, { size: 14, kind: 'mute', margin: '0 0 24px' });
  const rule = `<hr class="rule" style="border:0;border-top:1px solid ${COLORS.line};margin:24px 0">`;
  const ignore = paragraph(escapeHtml(email.ignore), { size: 14, kind: 'mute', margin: '0' });
  const body = `${title}${paragraph(escapeHtml(email.lead))}${button(email, link)}${validity}${fallback(email, link)}${rule}${ignore}`;
  return `<tr><td class="card" style="background:${COLORS.card};padding:32px 32px 36px;border-radius:0 0 16px 16px">${body}</td></tr>`;
}

function footer(email, baseUrl) {
  const site = escapeHtml(baseUrl);
  const link = (href, text) => `<a class="mute" href="${href}" style="color:${COLORS.mute};text-decoration:underline">${escapeHtml(text)}</a>`;
  const links = [link(`${site}/`, email.site), link(`${site}/privacy`, email.privacy), link(SOURCE_URL, email.source)].join(' &nbsp;&middot;&nbsp; ');
  const name = `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${COLORS.ball};margin-right:6px"></span><b class="ink" style="color:${COLORS.ink}">Tennis Stats</b>`;
  const lines = `${paragraph(name, { size: 15, margin: '0 0 6px' })}${paragraph(escapeHtml(email.tagline), { size: 13, kind: 'mute', margin: '0 0 10px' })}`;
  return `<tr><td align="center" style="padding:24px 16px 8px">${lines}${paragraph(links, { size: 13, kind: 'mute', margin: '0' })}</td></tr>`;
}

function bodyHtml(email, { link, baseUrl, language }) {
  const rows = `${banner(baseUrl, language)}${content(email, link)}${footer(email, baseUrl)}`;
  const column = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">${rows}</table>`;
  const page = `<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLORS.page}"><tr><td align="center" style="padding:24px 12px">${column}</td></tr></table>`;
  return `<body class="page" style="margin:0;padding:0;background:${COLORS.page}">${preheader(email)}${page}</body></html>`;
}

/** email: the texts of one language (i18n `email`); gives { subject, text, html }. Every value is escaped. */
export function signInEmail(email, { link, baseUrl, language }) {
  const html = `${head(email, language)}${bodyHtml(email, { link, baseUrl, language })}`;
  return { subject: email.subject, text: email.body(link), html };
}
