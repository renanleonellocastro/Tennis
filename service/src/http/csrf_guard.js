// Every form carries a token signed from a random value in an HttpOnly cookie, so another site can never post a
// form for a signed in person: it can neither read the cookie nor forge the signature.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SEED_BYTES = 24;

export class CsrfGuard {
  constructor(secret) {
    this.secret = secret;
  }

  newSeed() {
    return randomBytes(SEED_BYTES).toString('base64url');
  }

  tokenFor(seed) {
    return createHmac('sha256', this.secret).update(`csrf:${seed}`).digest('base64url');
  }

  isValid(seed, token) {
    if (!seed || typeof token !== 'string') {
      return false;
    }
    const expected = Buffer.from(this.tokenFor(seed));
    const given = Buffer.from(token);
    return expected.length === given.length && timingSafeEqual(expected, given);
  }
}
