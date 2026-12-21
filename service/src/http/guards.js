// Who may reach a page: signed in people, and members (signed in and with the current terms accepted).
import { hasAcceptedTerms } from '../domain/terms.js';
import { redirectReply } from './reply.js';

export function signedIn(handler) {
  return (context) => (context.user === null ? redirectReply('/login') : handler(context));
}

export function member(handler) {
  return signedIn((context) => (hasAcceptedTerms(context.user) ? handler(context) : redirectReply('/welcome')));
}

/** A path inside this site to go back to; anything else, such as another site, goes to the start. */
export function safeBack(path) {
  const isLocal = typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\');
  return isLocal ? path : '/';
}

/** The notice of a page after a redirect, picked by a query flag: `flags` maps a query name to a text. */
export function flashOf(query, flags) {
  const found = Object.keys(flags).find((name) => query.has(name));
  return found === undefined ? '' : flags[found];
}
