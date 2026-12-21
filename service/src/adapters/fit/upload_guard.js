// The first look at uploaded files, before anything parses them: how many, how big, and whether the bytes really
// start like a FIT file or a zip archive, whatever the name says.
import { ValidationError } from '../../domain/validation_error.js';

export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_NAME_LENGTH = 100;
const FIT_SIGNATURE = '.FIT';
const FIT_SIGNATURE_OFFSET = 8;
const ZIP_SIGNATURE = 'PK\u0003\u0004';
const KINDS = Object.freeze([
  { name: /\.fit$/i, signature: FIT_SIGNATURE, offset: FIT_SIGNATURE_OFFSET },
  { name: /\.zip$/i, signature: ZIP_SIGNATURE, offset: 0 },
]);

function startsLike(bytes, kind) {
  const found = String.fromCharCode(...bytes.subarray(kind.offset, kind.offset + kind.signature.length));
  return found === kind.signature;
}

function baseName(name) {
  return name.split(/[\\/]/).pop().slice(-MAX_NAME_LENGTH);
}

async function checkedFile(file) {
  const name = baseName(file.name);
  if (file.size > MAX_FILE_BYTES) {
    throw new ValidationError('fileTooLarge', { file: name });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = KINDS.find((candidate) => candidate.name.test(name));
  if (kind === undefined || !startsLike(bytes, kind)) {
    throw new ValidationError('notFitOrZip', { file: name });
  }
  return { name, bytes };
}

/** The files as { name, bytes }; a ValidationError for none, too many, too big or not FIT nor zip. */
export async function checkedUploads(files) {
  if (files.length === 0) {
    throw new ValidationError('noFiles');
  }
  if (files.length > MAX_FILES) {
    throw new ValidationError('tooManyFiles', { count: MAX_FILES });
  }
  return Promise.all(files.map(checkedFile));
}
