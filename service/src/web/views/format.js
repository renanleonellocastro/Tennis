// Dates and metric values in the language of the page. Dates are shown in UTC, the time zone the watch stores.
import { UNITS } from '../../domain/metric_catalog.js';

function dateFormat(view) {
  return new Intl.DateTimeFormat(view.t.locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatDate(view, isoText) {
  return dateFormat(view).format(new Date(isoText));
}

const UNIT_FORMATS = Object.freeze({
  [UNITS.percent]: (view, value) => `${value}%`,
  [UNITS.count]: (view, value) => String(value),
  [UNITS.minutes]: (view, value) => view.t.units.minutes(value),
});

export function formatMetric(view, metric, value) {
  return value === null || value === undefined ? view.t.units.none : UNIT_FORMATS[metric.unit](view, value);
}
