// Request bodies are read up to a limit and refused past it, whatever the Content-Length claims.
import { HttpError } from './http_error.js';

export const FORM_LIMIT_BYTES = 64 * 1024;

function tooLarge() {
  return new HttpError(413, 'tooLarge');
}

async function chunksUpTo(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) {
      throw tooLarge();
    }
    chunks.push(chunk);
  }
  return chunks;
}

export async function readBody(request, limit) {
  if (Number(request.headers['content-length'] ?? 0) > limit) {
    throw tooLarge();
  }
  return Buffer.concat(await chunksUpTo(request, limit));
}

export function isMultipart(request) {
  return (request.headers['content-type'] ?? '').startsWith('multipart/form-data');
}

/** The fields of an urlencoded form. */
export async function readForm(request) {
  return new URLSearchParams((await readBody(request, FORM_LIMIT_BYTES)).toString('utf8'));
}

/** The fields and files of a multipart form, parsed by the Fetch API of Node. */
export async function readMultipart(request, limit) {
  const body = await readBody(request, limit);
  const parsed = new Request('http://localhost/', { method: 'POST', headers: { 'content-type': request.headers['content-type'] }, body });
  try {
    return await parsed.formData();
  } catch {
    throw new HttpError(400, 'badRequest');
  }
}
