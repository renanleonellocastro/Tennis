// The account of a person: the first visit (name, terms, health consent), later changes, export and deletion.
import { isoOf } from '../domain/clock_time.js';
import { displayName } from '../domain/person_fields.js';
import { TERMS_VERSION } from '../domain/terms.js';
import { ValidationError } from '../domain/validation_error.js';

export class AccountService {
  /** deps: { users, loginTokens, library (MatchLibrary), clock, inTransaction(work) } */
  constructor(deps) {
    this.deps = deps;
  }

  /** The terms are required; the health consent is a separate choice, off unless the person ticks it. */
  completeOnboarding(user, { name, acceptsTerms, grantsHealthConsent }) {
    const checkedName = displayName(name);
    if (!acceptsTerms) {
      throw new ValidationError('mustAcceptTerms');
    }
    const now = isoOf(this.deps.clock.now());
    this.deps.users.rename(user.id, checkedName);
    this.deps.users.acceptTerms(user.id, TERMS_VERSION, now);
    this.deps.users.setHealthConsent(user.id, grantsHealthConsent ? now : null);
  }

  rename(user, name) {
    this.deps.users.rename(user.id, displayName(name));
  }

  grantHealthConsent(user) {
    this.deps.users.setHealthConsent(user.id, isoOf(this.deps.clock.now()));
  }

  withdrawHealthConsent(user) {
    this.deps.inTransaction(() => {
      this.deps.users.setHealthConsent(user.id, null);
      this.deps.library.stripHealthData(user);
    });
  }

  /** Everything kept about the person, in one document they can download. */
  exportData(user) {
    const account = { email: user.email, displayName: user.displayName, createdAt: user.createdAt };
    const consents = { termsVersion: user.termsVersion, termsAcceptedAt: user.termsAcceptedAt, healthDataConsentAt: user.healthConsentAt };
    return { exportedAt: isoOf(this.deps.clock.now()), account, consents, matches: this.deps.library.everything(user) };
  }

  /** The account, its sessions and every match, at once. */
  deleteAccount(user) {
    this.deps.inTransaction(() => {
      this.deps.loginTokens.deleteForEmail(user.email);
      this.deps.users.delete(user.id);
    });
  }
}
