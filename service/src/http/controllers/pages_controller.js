// The public pages: the start, the privacy policy and terms, the language, the ad choice and the health check.
import { hasAcceptedTerms } from '../../domain/terms.js';
import { isLanguage } from '../../web/i18n/languages.js';
import { consentPage } from '../../web/views/consent_view.js';
import { homePage } from '../../web/views/home_view.js';
import { privacyPage, termsPage } from '../../web/views/legal_view.js';
import { COOKIES, cookieOf } from '../cookies.js';
import { safeBack } from '../guards.js';
import { HttpError } from '../http_error.js';
import { redirectReply, withCookies } from '../reply.js';

const YEAR_SECONDS = 365 * 24 * 60 * 60;
const HALF_YEAR_SECONDS = YEAR_SECONDS / 2;
const AD_CHOICES = new Set(['granted', 'denied']);

export class PagesController {
  /** deps: { config } */
  constructor(deps) {
    this.deps = deps;
  }

  register(router) {
    router.add('GET', '/', (context) => this.home(context));
    router.add('GET', '/privacy', (context) => privacyPage(context.view));
    router.add('GET', '/terms', (context) => termsPage(context.view));
    router.add('GET', '/language', (context) => this.language(context));
    router.add('GET', '/consent', (context) => this.showConsent(context));
    router.add('POST', '/consent', (context) => this.consent(context));
    router.add('GET', '/healthz', () => ({ status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: 'ok', cookies: [] }));
  }

  home(context) {
    if (context.user === null) {
      return homePage(context.view);
    }
    return redirectReply(hasAcceptedTerms(context.user) ? '/history' : '/welcome');
  }

  cookie(name, value, maxAgeSeconds) {
    return cookieOf(name, value, { maxAgeSeconds, isSecure: this.deps.config.isSecure });
  }

  language(context) {
    const language = context.query.get('to');
    const reply = redirectReply(safeBack(context.query.get('back')));
    return isLanguage(language) ? withCookies(reply, this.cookie(COOKIES.language, language, YEAR_SECONDS)) : reply;
  }

  showConsent(context) {
    if (this.deps.config.ads === null) {
      throw new HttpError(404, 'notFound');
    }
    return consentPage(context.view);
  }

  /** The choice lasts six months, then the banner asks again. */
  consent(context) {
    const choice = context.form.get('choice');
    if (!AD_CHOICES.has(choice)) {
      throw new HttpError(400, 'badRequest');
    }
    return withCookies(redirectReply(safeBack(context.form.get('back'))), this.cookie(COOKIES.ads, choice, HALF_YEAR_SECONDS));
  }
}
