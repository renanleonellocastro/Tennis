// The two things the service keeps about a person, checked before they are stored.
import { ValidationError } from './validation_error.js';

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const MAX_EMAIL_LENGTH = 254;
export const MAX_NAME_LENGTH = 40;

export function normalizedEmail(text) {
  const email = String(text ?? '').trim().toLowerCase();
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL.test(email)) {
    throw new ValidationError('badEmail');
  }
  return email;
}

export function displayName(text) {
  const name = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
    throw new ValidationError('badName');
  }
  return name;
}

/** The name of an opponent is optional; an empty one shows the default name of the language. */
export function opponentName(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH);
}
