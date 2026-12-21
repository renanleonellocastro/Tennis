// The composition root: every part of the service built and wired once, from the settings and the edges of the
// outside world (database, clock, email sender, file reader, log), so tests can pass their own.
import { fileURLToPath } from 'node:url';
import { inTransaction } from './adapters/persistence/database.js';
import { LoginTokenStore } from './adapters/persistence/login_token_store.js';
import { MatchStore } from './adapters/persistence/match_store.js';
import { SessionStore } from './adapters/persistence/session_store.js';
import { UserStore } from './adapters/persistence/user_store.js';
import { TokenFactory } from './adapters/security/token_factory.js';
import { AccountService } from './application/account_service.js';
import { LoginService } from './application/login_service.js';
import { MatchLibrary } from './application/match_library.js';
import { AppServer } from './http/app_server.js';
import { AccountController } from './http/controllers/account_controller.js';
import { AuthController } from './http/controllers/auth_controller.js';
import { HistoryController } from './http/controllers/history_controller.js';
import { MatchController } from './http/controllers/match_controller.js';
import { PagesController } from './http/controllers/pages_controller.js';
import { CsrfGuard } from './http/csrf_guard.js';
import { RateLimiter } from './http/rate_limiter.js';
import { Router } from './http/router.js';
import { StaticFiles } from './http/static_files.js';
import { signInEmail } from './web/email/sign_in_email.js';
import { TEXTS } from './web/i18n/languages.js';
import { viewContextFactory } from './web/view_context.js';
import { errorPage } from './web/views/error_view.js';

const MINUTE_MS = 60 * 1000;
const folder = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const STATIC_MOUNTS = Object.freeze([
  { prefix: '/static/', root: folder('../public') },
  { prefix: '/viewer/js/', root: folder('../../viewer/js') },
  { prefix: '/viewer/css/', root: folder('../../viewer/css') },
  { prefix: '/viewer/fonts/', root: folder('../../viewer/fonts') },
]);

/** The limits of the actions someone could abuse: asking for links, using them and uploading files. */
export function rateLimits(clock) {
  const limiter = (limit, minutes) => new RateLimiter({ limit, windowMs: minutes * MINUTE_MS, clock });
  return { loginByAddress: limiter(10, 15), loginByEmail: limiter(3, 15), verifyByAddress: limiter(30, 15), uploadByUser: limiter(30, 60) };
}

function stores(database) {
  return { users: new UserStore(database), loginTokens: new LoginTokenStore(database), sessions: new SessionStore(database), matches: new MatchStore(database) };
}

/** The sign in email in the language of the person, with the images and links of the site at `baseUrl`. */
export function emailComposer(baseUrl) {
  return ({ to, language, link }) => ({ to, ...signInEmail(TEXTS[language].email, { link, baseUrl, language }) });
}

function services({ config, database, clock, mailer, reader }) {
  const store = stores(database);
  const linkTo = (token) => `${config.baseUrl}/login/verify?token=${encodeURIComponent(token)}`;
  const login = new LoginService({ ...store, mailer, clock, tokens: new TokenFactory(), composeEmail: emailComposer(config.baseUrl), linkTo });
  const library = new MatchLibrary({ matches: store.matches, reader, clock });
  const account = new AccountService({ ...store, library, clock, inTransaction: (work) => inTransaction(database, work) });
  return { login, library, account };
}

function routerOf(config, built, limits) {
  const router = new Router();
  new PagesController({ config }).register(router);
  new AuthController({ ...built, limits, config }).register(router);
  new MatchController({ library: built.library, limits }).register(router);
  new HistoryController({ library: built.library }).register(router);
  new AccountController({ ...built, config }).register(router);
  return router;
}

/** edges: { config, database, clock, mailer, reader, log, limits? }; gives the AppServer with its request listener. */
export function createApp(edges) {
  const { config } = edges;
  const built = services(edges);
  const router = routerOf(config, built, edges.limits ?? rateLimits(edges.clock));
  const viewContext = viewContextFactory({ ads: config.ads, operator: config.operator });
  const errorReply = (context, error) => errorPage(context.view, error);
  const parts = { router, staticFiles: new StaticFiles(STATIC_MOUNTS), csrf: new CsrfGuard(config.secret), viewContext, errorReply };
  return new AppServer({ ...parts, config, login: built.login, log: edges.log });
}
