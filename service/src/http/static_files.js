// The files of the pages: the service's own (public/) and the web viewer's code, styles and fonts, which the report
// page reuses as they are. Nothing outside these folders can be reached.
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const TYPES = Object.freeze({
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
});
const MAX_AGE_SECONDS = 300;

function decoded(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return '\0';
  }
}

/** The file inside the root, or null for a path that leaves it (../) or holds a NUL byte. */
function insideRoot(root, relative) {
  if (relative.includes('\0')) {
    return null;
  }
  const target = resolve(root, relative);
  return target.startsWith(root + sep) ? target : null;
}

async function contentOf(path) {
  try {
    return await readFile(path);
  } catch {
    return null;
  }
}

async function fileReply(mount, pathname) {
  const type = TYPES[extname(pathname)];
  const path = insideRoot(mount.root, decoded(pathname.slice(mount.prefix.length)));
  const body = type && path ? await contentOf(path) : null;
  if (body === null) {
    return { status: 404, headers: { 'content-type': TYPES['.txt'] }, body: 'Not found', cookies: [] };
  }
  return { status: 200, headers: { 'content-type': type, 'cache-control': `public, max-age=${MAX_AGE_SECONDS}` }, body, cookies: [] };
}

export class StaticFiles {
  /** mounts: [{ prefix: '/static/', root: '/absolute/folder' }] */
  constructor(mounts) {
    this.mounts = mounts.map(({ prefix, root }) => ({ prefix, root: resolve(root) }));
  }

  /** The reply for a file under a mount, or null when the path is not one of them. */
  async serve(method, pathname) {
    const mount = this.mounts.find((candidate) => pathname.startsWith(candidate.prefix));
    if (mount === undefined || (method !== 'GET' && method !== 'HEAD')) {
      return null;
    }
    return fileReply(mount, pathname);
  }
}
