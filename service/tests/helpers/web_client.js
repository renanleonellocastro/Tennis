// A small browser for the integration tests: it keeps cookies, reads the form token of the last page and posts
// forms and files like a person would, without following redirects so tests can check them.
import { readFile } from 'node:fs/promises';

const TOKEN = /name="csrf" value="([^"]+)"/;
const UPLOAD_ACTION = /action="(\/upload\?csrf=[^"]+)"/;

function decodeEntities(text) {
  return text.replace(/&amp;/g, '&');
}

export class WebClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
    this.lastPage = '';
  }

  cookieHeader() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  }

  remember(response) {
    for (const line of response.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split('; ');
      const [name, value] = pair.split('=');
      const isExpired = attributes.includes('Max-Age=0');
      isExpired ? this.cookies.delete(name) : this.cookies.set(name, value);
    }
  }

  async request(path, init = {}) {
    const headers = { cookie: this.cookieHeader(), ...init.headers };
    const response = await fetch(`${this.baseUrl}${path}`, { ...init, headers, redirect: 'manual' });
    this.remember(response);
    const body = await response.text();
    if ((response.headers.get('content-type') ?? '').startsWith('text/html')) {
      this.lastPage = body;
    }
    return { status: response.status, headers: response.headers, body, location: response.headers.get('location') };
  }

  get(path) {
    return this.request(path);
  }

  token() {
    return TOKEN.exec(this.lastPage)?.[1] ?? '';
  }

  post(path, fields = {}, { withToken = true, headers = {} } = {}) {
    const body = new URLSearchParams(withToken ? { csrf: this.token(), ...fields } : fields);
    return this.request(path, { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers } });
  }

  /** Posts files to the upload form, with the action (and its token) of the upload page last read. */
  async upload(files, fields = {}) {
    const form = new FormData();
    for (const { name, bytes } of files) {
      form.append('files', new Blob([bytes]), name);
    }
    Object.entries(fields).forEach(([name, value]) => form.append(name, value));
    const action = decodeEntities(UPLOAD_ACTION.exec(this.lastPage)?.[1] ?? '/upload');
    return this.request(action, { method: 'POST', body: form });
  }
}

export async function fixture(name) {
  return { name, bytes: await readFile(new URL(`../fixtures/${name}`, import.meta.url)) };
}
