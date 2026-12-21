// Two or more matches side by side: a column per match, a row per metric, the best of each row marked.
import { adSlot } from './ads.js';
import { formatDate, formatMetric } from './format.js';
import { band, escapeHtml } from './html.js';
import { pageReply } from './layout.js';

function columnHead(view, match) {
  const name = match.kind === 'practice' ? view.t.history.practice : escapeHtml(match.opponent || view.viewerTexts.defaultNames[1]);
  const result = `<span class="result ${match.result}">${view.t.history.resultLabels[match.result]}</span>`;
  return `<th scope="col"><a href="/matches/${match.id}">${name}</a><span class="small">${formatDate(view, match.playedAt)}</span><span class="num">${escapeHtml(match.summary.score)}</span>${result}</th>`;
}

function cell(view, metric, value, isBest) {
  const best = isBest ? ` <span class="best-mark">${view.t.compare.best}</span>` : '';
  return `<td${isBest ? ' class="best"' : ''}>${formatMetric(view, metric, value)}${best}</td>`;
}

function bodyRow(view, { metric, values, best }) {
  const cells = values.map((value, index) => cell(view, metric, value, best.includes(index))).join('');
  return `<tr><th scope="row">${view.t.metrics[metric.key]}</th>${cells}</tr>`;
}

export function comparePage(view, { matches, rows }) {
  const c = view.t.compare;
  const head = `<thead><tr><th scope="col">${c.metric}</th>${matches.map((match) => columnHead(view, match)).join('')}</tr></thead>`;
  const table = `<div class="table-scroll" tabindex="0" role="region" aria-label="${c.title}"><table class="compare">${head}<tbody>${rows.map((row) => bodyRow(view, row)).join('')}</tbody></table></div>`;
  const content = `<p><a href="/history">${c.back}</a></p><section class="card">${table}</section>`;
  return pageReply(view, { title: c.title, body: `${band(`<h1>${c.title}</h1><p>${c.lead}</p>`, 'hero')}${band(content)}${adSlot(view)}`, hasAds: true });
}

export function compareTooFewPage(view) {
  const c = view.t.compare;
  const body = `<p>${c.tooFew}</p><p><a class="button primary" href="/history">${c.back}</a></p>`;
  return pageReply(view, { title: c.title, body: `${band(`<h1>${c.title}</h1>`, 'hero')}${band(body, 'narrow')}`, status: 400 });
}
