// Signing in without a password: a one time link sent by email opens a session. The link lasts minutes, the
// session a month, and the database keeps only hashes of both.
import { daysAfter, isoOf, minutesAfter } from '../domain/clock_time.js';
import { normalizedEmail } from '../domain/person_fields.js';

export const LINK_MINUTES = 15;
export const SESSION_DAYS = 30;

export class LoginService {
  /** deps: { users, loginTokens, sessions, mailer, clock, tokens, composeEmail({ to, language, link }), linkTo(token) } */
  constructor(deps) {
    this.deps = deps;
  }

  /** Sends the link; a ValidationError for an address that is not one. Unknown addresses get a link too. */
  async requestLink(emailText, language) {
    const { loginTokens, tokens, clock, mailer, composeEmail, linkTo } = this.deps;
    const email = normalizedEmail(emailText);
    const now = clock.now();
    loginTokens.deleteExpired(isoOf(now));
    const token = tokens.newToken();
    loginTokens.save(tokens.hashOf(token), email, isoOf(minutesAfter(now, LINK_MINUTES)));
    await mailer.send(composeEmail({ to: email, language, link: linkTo(token) }));
  }

  /** { user, sessionToken } for a valid link, creating the account on the first sign in; null otherwise. */
  completeLogin(token) {
    const { loginTokens, tokens, clock, users } = this.deps;
    const now = clock.now();
    const email = loginTokens.take(tokens.hashOf(String(token)), isoOf(now));
    if (email === null) {
      return null;
    }
    const user = users.findByEmail(email) ?? users.create(email, isoOf(now));
    return { user, sessionToken: this.openSession(user.id, now) };
  }

  openSession(userId, now) {
    const { sessions, tokens } = this.deps;
    sessions.deleteExpired(isoOf(now));
    const token = tokens.newToken();
    sessions.save(tokens.hashOf(token), userId, isoOf(daysAfter(now, SESSION_DAYS)));
    return token;
  }

  userOfSession(token) {
    const { sessions, tokens, clock, users } = this.deps;
    if (!token) {
      return null;
    }
    const userId = sessions.userIdOf(tokens.hashOf(token), isoOf(clock.now()));
    return userId === null ? null : users.findById(userId);
  }

  logout(token) {
    if (token) {
      this.deps.sessions.delete(this.deps.tokens.hashOf(token));
    }
  }
}
