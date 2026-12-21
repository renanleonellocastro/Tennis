// The filters of the history page, read from the query string. Anything unknown or malformed is dropped, never
// passed on, so the store only ever sees values it expects.
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = new Set(['match', 'practice']);
const RESULTS = new Set(['won', 'lost', 'open']);
export const MAX_OPPONENT_LENGTH = 60;

function dateOf(text) {
  return DATE.test(text) && !Number.isNaN(Date.parse(text)) ? text : '';
}

function oneOf(allowed, text) {
  return allowed.has(text) ? text : '';
}

/** { from, to, kind, result, opponent }, each an empty text when not filtering. */
export function parseHistoryFilter(query) {
  const read = (name) => (query.get(name) ?? '').trim();
  return Object.freeze({
    from: dateOf(read('from')),
    to: dateOf(read('to')),
    kind: oneOf(KINDS, read('kind')),
    result: oneOf(RESULTS, read('result')),
    opponent: read('opponent').slice(0, MAX_OPPONENT_LENGTH),
  });
}

export function isFiltering(filter) {
  return Object.values(filter).some((value) => value !== '');
}
