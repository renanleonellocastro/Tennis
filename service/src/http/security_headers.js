// The headers of every answer. Scripts, styles, fonts and images come from this site only; the ad network is
// allowed only on a page that loads ads, which happens only after the person accepted them.
const BASE_POLICY = Object.freeze({
  'default-src': ["'self'"],
  'img-src': ["'self'", 'data:'],
  'style-src': ["'self'", "'unsafe-inline'"],
  'script-src': ["'self'"],
  'connect-src': ["'self'"],
  'frame-src': ["'none'"],
  'object-src': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
});
const AD_SOURCES = Object.freeze({
  'img-src': ['https:'],
  'script-src': ['https://pagead2.googlesyndication.com', 'https://*.adtrafficquality.google', 'https://www.googletagservices.com'],
  'connect-src': ['https://pagead2.googlesyndication.com', 'https://*.adtrafficquality.google'],
  'frame-src': ['https://googleads.g.doubleclick.net', 'https://tpc.googlesyndication.com', 'https://*.adtrafficquality.google', 'https://www.google.com'],
});

function withAds(policy) {
  const merged = { ...policy };
  for (const [directive, sources] of Object.entries(AD_SOURCES)) {
    merged[directive] = [...policy[directive].filter((source) => source !== "'none'"), ...sources];
  }
  return merged;
}

function policyText(policy) {
  return Object.entries(policy).map(([directive, sources]) => `${directive} ${sources.join(' ')}`).join('; ');
}

export function securityHeaders({ isSecure, loadsAds }) {
  const headers = {
    'content-security-policy': policyText(loadsAds ? withAds(BASE_POLICY) : BASE_POLICY),
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'cross-origin-opener-policy': 'same-origin',
  };
  return isSecure ? { ...headers, 'strict-transport-security': 'max-age=31536000' } : headers;
}
