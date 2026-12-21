// The account page and what it does: the name, the health data consent, the export and the deletion.
import { accountPage, goodbyePage } from '../../web/views/account_view.js';
import { COOKIES, cookieOf } from '../cookies.js';
import { flashOf, member } from '../guards.js';
import { HttpError } from '../http_error.js';
import { downloadReply, redirectReply, withCookies } from '../reply.js';
import { messageOf, replyToInvalid } from '../validation_reply.js';

const EXPORT_NAME = 'tennis-stats-data.json';

export class AccountController {
  /** deps: { account, login, config } */
  constructor(deps) {
    this.deps = deps;
  }

  register(router) {
    router.add('GET', '/account', member((context) => this.show(context)));
    router.add('POST', '/account/name', member((context) => this.rename(context)));
    router.add('POST', '/account/health/grant', member((context) => this.changeConsent(context, 'grantHealthConsent', 'granted')));
    router.add('POST', '/account/health/withdraw', member((context) => this.changeConsent(context, 'withdrawHealthConsent', 'withdrawn')));
    router.add('GET', '/account/export', member((context) => this.export(context)));
    router.add('POST', '/account/delete', member((context) => this.delete(context)));
  }

  show(context) {
    const a = context.view.t.account;
    return accountPage(context.view, { flash: flashOf(context.query, { saved: a.saved, granted: a.granted, withdrawn: a.withdrawn }) });
  }

  rename(context) {
    try {
      this.deps.account.rename(context.user, context.form.get('name'));
      return redirectReply('/account?saved');
    } catch (error) {
      return replyToInvalid(error, () => accountPage(context.view, { error: messageOf(context.view, error), status: 422 }));
    }
  }

  changeConsent(context, action, flag) {
    this.deps.account[action](context.user);
    return redirectReply(`/account?${flag}`);
  }

  export(context) {
    const data = this.deps.account.exportData(context.user);
    return downloadReply(JSON.stringify(data, null, 2), EXPORT_NAME, 'application/json; charset=utf-8');
  }

  delete(context) {
    if (context.form.get('confirm') !== 'yes') {
      throw new HttpError(400, 'badRequest');
    }
    this.deps.account.deleteAccount(context.user);
    const cleared = cookieOf(COOKIES.session, '', { maxAgeSeconds: 0, isSecure: this.deps.config.isSecure });
    return withCookies(goodbyePage({ ...context.view, user: null, isMember: false }), cleared);
  }
}
