// The history with its filters and trends, and the comparison of the matches picked there.
import { compareMatches } from '../../domain/comparison.js';
import { parseHistoryFilter } from '../../domain/history_filter.js';
import { MATCH_METRICS, TREND_KEYS } from '../../domain/metric_catalog.js';
import { trendOf } from '../../domain/trend.js';
import { comparePage, compareTooFewPage } from '../../web/views/compare_view.js';
import { historyPage } from '../../web/views/history_view.js';
import { flashOf, member } from '../guards.js';
import { HttpError } from '../http_error.js';

const MIN_COMPARED = 2;
const MAX_COMPARED = 6;
const ID = /^[1-9][0-9]{0,11}$/;

function trendsOf(entries) {
  const metrics = MATCH_METRICS.filter((metric) => TREND_KEYS.includes(metric.key));
  return metrics.map((metric) => ({ metric, points: trendOf(entries, metric.key) })).filter((trend) => trend.points !== null);
}

function pickedIds(query) {
  const ids = [...new Set(query.getAll('id'))];
  return ids.every((id) => ID.test(id)) ? ids.map(Number) : [];
}

export class HistoryController {
  /** deps: { library } */
  constructor(deps) {
    this.deps = deps;
  }

  register(router) {
    router.add('GET', '/history', member((context) => this.history(context)));
    router.add('GET', '/compare', member((context) => this.compare(context)));
  }

  history(context) {
    const { view, user, query } = context;
    const filter = parseHistoryFilter(query);
    const entries = this.deps.library.history(user, filter);
    const saved = Number(query.get('saved')) || 0;
    const flash = flashOf(query, { saved: view.t.history.uploadedMany(saved), deleted: view.t.history.deleted });
    return historyPage(view, { filter, entries, opponents: this.deps.library.opponents(user), trends: trendsOf(entries), flash });
  }

  compare(context) {
    const ids = pickedIds(context.query);
    if (ids.length < MIN_COMPARED || ids.length > MAX_COMPARED) {
      return compareTooFewPage(context.view);
    }
    const matches = this.deps.library.compare(context.user, ids);
    if (matches.length !== ids.length) {
      throw new HttpError(404, 'notFound');
    }
    return comparePage(context.view, { matches, rows: compareMatches(matches) });
  }
}
