// The history of a person: filters, the trends of the main metrics and the list of saved matches, from which two or
// more can be picked for a comparison.
import { isFiltering } from '../../domain/history_filter.js';
import { adSlot } from './ads.js';
import { formatDate } from './format.js';
import { band, escapeHtml, notice } from './html.js';
import { pageReply } from './layout.js';
import { trendChart } from './trend_chart.js';

function options(labels, chosen) {
  return Object.entries(labels).map(([value, label]) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${label}</option>`).join('');
}

function filterFields(view, filter, opponents) {
  const h = view.t.history;
  const list = opponents.map((name) => `<option value="${escapeHtml(name)}"></option>`).join('');
  return `<label class="field">${h.from}<input type="date" name="from" value="${filter.from}"></label>
<label class="field">${h.to}<input type="date" name="to" value="${filter.to}"></label>
<label class="field">${h.kind}<select name="kind">${options(h.kinds, filter.kind)}</select></label>
<label class="field">${h.result}<select name="result">${options(h.results, filter.result)}</select></label>
<label class="field">${h.opponent}<input name="opponent" list="opponents" value="${escapeHtml(filter.opponent)}"><datalist id="opponents">${list}</datalist></label>`;
}

function filters(view, filter, opponents) {
  const h = view.t.history;
  const actions = `<div class="actions"><button type="submit" class="primary">${h.apply}</button><a class="button ghost" href="/history">${h.clear}</a></div>`;
  return `<details class="card filters"${isFiltering(filter) ? ' open' : ''}><summary>${h.filters}</summary>
<form method="get" action="/history" class="filter-grid">${filterFields(view, filter, opponents)}${actions}</form></details>`;
}

function trendsSection(view, trends) {
  if (trends.length === 0) {
    return '';
  }
  const charts = trends.map(({ metric, points }) => trendChart(view, metric, points)).join('');
  return `<section class="card trends"><h2>${view.t.history.trendsTitle}</h2><p class="hint">${view.t.history.trendsHint}</p><div class="trend-grid">${charts}</div></section>`;
}

function titleOf(view, entry) {
  if (entry.kind === 'practice') {
    return view.t.history.practice;
  }
  return view.t.history.versus(escapeHtml(entry.opponent || view.viewerTexts.defaultNames[1]));
}

function row(view, entry) {
  const h = view.t.history;
  const pick = `<label class="pick"><input type="checkbox" name="id" value="${entry.id}"><span class="visually-hidden">${h.pick}</span></label>`;
  const result = `<span class="result ${entry.result}">${h.resultLabels[entry.result]}</span>`;
  const facts = `<span class="small">${formatDate(view, entry.playedAt)}</span><a class="title" href="/matches/${entry.id}">${titleOf(view, entry)}</a>`;
  return `<li class="match-row">${pick}<div class="facts-col">${facts}<span class="score num">${escapeHtml(entry.summary.score)}</span></div>${result}</li>`;
}

function matchList(view, entries) {
  const h = view.t.history;
  const rows = entries.map((entry) => row(view, entry)).join('');
  return `<form method="get" action="/compare" class="card list"><h2>${h.listTitle(entries.length)}</h2><p class="hint">${h.compareHint}</p>
<ul class="matches">${rows}</ul><button type="submit" class="primary">${h.compare}</button></form>`;
}

function emptyState(view, isFiltered) {
  const h = view.t.history;
  const text = isFiltered ? h.noResults : h.empty;
  return `<section class="card"><p>${text}</p><p><a class="button primary" href="/upload">${view.t.nav.upload}</a></p></section>`;
}

export function historyPage(view, { filter, entries, opponents, trends, flash = '' }) {
  const h = view.t.history;
  const hero = band(`<h1>${h.title}</h1><p>${h.lead}</p><p class="actions"><a class="button primary-ball" href="/upload">${h.upload}</a></p>`, 'hero');
  const content = entries.length === 0 ? emptyState(view, isFiltering(filter)) : `${trendsSection(view, trends)}${matchList(view, entries)}`;
  const main = `<div class="in column">${notice(flash)}${filters(view, filter, opponents)}${content}</div>`;
  return pageReply(view, { title: h.title, body: `${hero}<div class="band">${main}</div>${adSlot(view)}`, scripts: ['/static/js/tips_main.js'], hasAds: true });
}
