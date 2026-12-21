// The address of the person, for rate limits only (never stored). Behind the tunnel the proxy names it in
// X-Forwarded-For; the last entry is the one the nearest proxy wrote, so a client cannot choose it.
export function clientAddressOf(request, trustsProxy) {
  const forwarded = trustsProxy ? (request.headers['x-forwarded-for'] ?? '') : '';
  const last = forwarded.split(',').pop().trim();
  return last || request.socket.remoteAddress || 'unknown';
}
