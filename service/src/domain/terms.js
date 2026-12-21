// The version of the terms and privacy policy in force. A new version asks everyone to read and accept again.
export const TERMS_VERSION = '2026-12-21';

export function hasAcceptedTerms(user) {
  return user.termsVersion === TERMS_VERSION;
}

export function hasHealthConsent(user) {
  return user.healthConsentAt !== null;
}
