// Every request goes through here: static files, then the person and the language, the checks of a posted form,
// the route, and the headers and cookies of the answer. Errors become an error page, never a stack trace.
import { readForm, isMultipart } from './body_reader.js';
import { clientAddressOf } from './client_address.js';
import { COOKIES, cookieOf, parseCookies } from './cookies.js';
import { HttpError } from './http_error.js';
import { securityHeaders } from './security_headers.js';
import { withCookies } from './reply.js';

const SEED_COOKIE_SECONDS = 30 * 24 * 60 * 60;
const SAFE_FETCH_SITES = new Set(['same-origin', 'none']);

export class AppServer {
  /** deps: { config, router, staticFiles, csrf, login, viewContext(context), errorReply(context, error), log } */
  constructor(deps) {
    this.deps = deps;
  }

  listener() {
    return (request, response) => this.handle(request, response);
  }

  async handle(request, response) {
    const url = new URL(request.url, this.deps.config.baseUrl);
    const context = this.contextOf(request, url);
    let reply;
    try {
      reply = (await this.deps.staticFiles.serve(request.method, url.pathname)) ?? (await this.routed(context));
    } catch (error) {
      reply = this.failureOf(context, error);
    }
    this.send(response, this.withSeed(context, reply));
  }

  contextOf(request, url) {
    const cookies = parseCookies(request.headers.cookie);
    const seed = cookies.get(COOKIES.csrf);
    const csrfSeed = seed ?? this.deps.csrf.newSeed();
    const user = this.deps.login.userOfSession(cookies.get(COOKIES.session));
    const address = clientAddressOf(request, this.deps.config.trustsProxy);
    const context = { request, method: request.method, path: url.pathname, query: url.searchParams, cookies, address, user };
    Object.assign(context, { csrfSeed, isNewSeed: seed === undefined, csrfToken: this.deps.csrf.tokenFor(csrfSeed), form: null, params: {} });
    return Object.assign(context, { view: this.deps.viewContext(context) });
  }

  async routed(context) {
    const route = this.deps.router.match(context.method, context.path);
    if (route === null) {
      throw new HttpError(404, 'notFound');
    }
    if (context.method === 'POST') {
      await this.checkPost(context);
    }
    return route.handler({ ...context, params: route.params });
  }

  /** Same origin only, and the signed token of the form (in the URL for a file upload, read before its body). */
  async checkPost(context) {
    const { request } = context;
    if (this.isCrossSite(request)) {
      throw new HttpError(403, 'forbidden');
    }
    context.form = isMultipart(request) ? null : await readForm(request);
    const token = context.form?.get('csrf') ?? context.query.get('csrf');
    if (!this.deps.csrf.isValid(context.csrfSeed, token)) {
      throw new HttpError(403, 'forbidden');
    }
  }

  isCrossSite(request) {
    const site = request.headers['sec-fetch-site'];
    const origin = request.headers.origin;
    return Boolean((site && !SAFE_FETCH_SITES.has(site)) || (origin && origin !== this.deps.config.baseUrl));
  }

  failureOf(context, error) {
    if (!(error instanceof HttpError)) {
      this.deps.log(`Unexpected error on ${context.method} ${context.path}: ${error.stack}`);
    }
    return this.deps.errorReply(context, error instanceof HttpError ? error : new HttpError(500, 'unexpected'));
  }

  withSeed(context, reply) {
    if (!context.isNewSeed) {
      return reply;
    }
    return withCookies(reply, cookieOf(COOKIES.csrf, context.csrfSeed, { maxAgeSeconds: SEED_COOKIE_SECONDS, isSecure: this.deps.config.isSecure }));
  }

  send(response, reply) {
    const headers = { ...securityHeaders({ isSecure: this.deps.config.isSecure, loadsAds: reply.loadsAds === true }), ...reply.headers };
    if (reply.cookies.length > 0) {
      headers['set-cookie'] = reply.cookies;
    }
    response.writeHead(reply.status, headers);
    response.end(reply.body);
  }
}
