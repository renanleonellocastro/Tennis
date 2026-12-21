// Signing in and out, and the first visit after signing in.
import { SESSION_DAYS } from '../../application/login_service.js';
import { normalizedEmail } from '../../domain/person_fields.js';
import { hasAcceptedTerms } from '../../domain/terms.js';
import { invalidLinkPage, loginPage, loginSentPage, verifyPage } from '../../web/views/login_views.js';
import { welcomePage } from '../../web/views/welcome_view.js';
import { COOKIES, cookieOf } from '../cookies.js';
import { signedIn } from '../guards.js';
import { HttpError } from '../http_error.js';
import { redirectReply, withCookies } from '../reply.js';
import { messageOf, replyToInvalid } from '../validation_reply.js';

const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60;
const MAX_TOKEN_LENGTH = 100;

function tokenOf(params) {
  return (params.get('token') ?? '').slice(0, MAX_TOKEN_LENGTH);
}

export class AuthController {
  /** deps: { login, account, limits, config } */
  constructor(deps) {
    this.deps = deps;
  }

  register(router) {
    router.add('GET', '/login', (context) => this.showLogin(context));
    router.add('POST', '/login', (context) => this.sendLink(context));
    router.add('GET', '/login/verify', (context) => verifyPage(context.view, tokenOf(context.query)));
    router.add('POST', '/login/verify', (context) => this.verify(context));
    router.add('POST', '/logout', (context) => this.logout(context));
    router.add('GET', '/welcome', signedIn((context) => this.showWelcome(context)));
    router.add('POST', '/welcome', signedIn((context) => this.welcome(context)));
  }

  showLogin(context) {
    return context.user === null ? loginPage(context.view) : redirectReply('/history');
  }

  async sendLink(context) {
    const typed = context.form.get('email') ?? '';
    try {
      const email = normalizedEmail(typed);
      this.throttleLogin(context.address, email);
      await this.deps.login.requestLink(email, context.view.language);
      return loginSentPage(context.view, email);
    } catch (error) {
      return replyToInvalid(error, () => loginPage(context.view, { error: messageOf(context.view, error), email: typed, status: 422 }));
    }
  }

  throttleLogin(address, email) {
    const { limits } = this.deps;
    if (!limits.loginByAddress.tryTake(address) || !limits.loginByEmail.tryTake(email)) {
      throw new HttpError(429, 'tooMany');
    }
  }

  verify(context) {
    if (!this.deps.limits.verifyByAddress.tryTake(context.address)) {
      throw new HttpError(429, 'tooMany');
    }
    const signIn = this.deps.login.completeLogin(tokenOf(context.form));
    if (signIn === null) {
      return invalidLinkPage(context.view);
    }
    const cookie = cookieOf(COOKIES.session, signIn.sessionToken, { maxAgeSeconds: SESSION_SECONDS, isSecure: this.deps.config.isSecure });
    return withCookies(redirectReply(hasAcceptedTerms(signIn.user) ? '/history' : '/welcome'), cookie);
  }

  logout(context) {
    this.deps.login.logout(context.cookies.get(COOKIES.session));
    return withCookies(redirectReply('/'), cookieOf(COOKIES.session, '', { maxAgeSeconds: 0, isSecure: this.deps.config.isSecure }));
  }

  showWelcome(context) {
    return hasAcceptedTerms(context.user) ? redirectReply('/history') : welcomePage(context.view, { name: context.user.displayName });
  }

  welcome(context) {
    const { form, view } = context;
    const choices = { name: form.get('name') ?? '', acceptsTerms: form.get('terms') === 'yes', grantsHealthConsent: form.get('health') === 'yes' };
    try {
      this.deps.account.completeOnboarding(context.user, choices);
      return redirectReply('/upload');
    } catch (error) {
      return replyToInvalid(error, () => welcomePage(view, { error: messageOf(view, error), name: choices.name, status: 422 }));
    }
  }
}
