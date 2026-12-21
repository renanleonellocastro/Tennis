// The answers a handler gives: an HTML page, a redirect or a download, each with the cookies it sets.
const HTML = 'text/html; charset=utf-8';

export function htmlReply(body, { status = 200, loadsAds = false } = {}) {
  return { status, headers: { 'content-type': HTML, 'cache-control': 'no-store' }, body, cookies: [], loadsAds };
}

/** 303 See Other: the browser follows with a GET, so a reload never posts a form again. */
export function redirectReply(location) {
  return { status: 303, headers: { location, 'cache-control': 'no-store' }, body: '', cookies: [] };
}

export function downloadReply(body, fileName, type) {
  const headers = { 'content-type': type, 'content-disposition': `attachment; filename="${fileName}"`, 'cache-control': 'no-store' };
  return { status: 200, headers, body, cookies: [] };
}

export function withCookies(reply, ...cookies) {
  return { ...reply, cookies: [...reply.cookies, ...cookies] };
}
