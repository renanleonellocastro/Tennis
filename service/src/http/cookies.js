// Reading the Cookie header and writing Set-Cookie values. Every cookie of the service is HttpOnly and SameSite=Lax.
export const COOKIES = Object.freeze({
  session: 'tennis_session',
  csrf: 'tennis_csrf',
  language: 'tennis_language',
  ads: 'tennis_ads',
});

export function parseCookies(header) {
  const pairs = (header ?? '').split(';').map((part) => part.trim().split('='));
  return new Map(pairs.filter(([name, value]) => name && value !== undefined).map(([name, value]) => [name, decodeURIComponent(value)]));
}

/** A Set-Cookie value; `maxAgeSeconds` 0 deletes the cookie. */
export function cookieOf(name, value, { maxAgeSeconds, isSecure }) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${maxAgeSeconds}`, 'HttpOnly', 'SameSite=Lax'];
  return (isSecure ? [...parts, 'Secure'] : parts).join('; ');
}
