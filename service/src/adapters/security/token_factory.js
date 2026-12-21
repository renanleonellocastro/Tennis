// Secret tokens for sign in links and sessions: 256 random bits, kept only as their SHA-256 hash.
import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;

export class TokenFactory {
  newToken() {
    return randomBytes(TOKEN_BYTES).toString('base64url');
  }

  hashOf(token) {
    return createHash('sha256').update(token).digest('hex');
  }
}
