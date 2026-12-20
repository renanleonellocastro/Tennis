// Turns what the person dropped (.fit files and the .zip of Garmin Connect) into the FIT files to read.
import { ExportError } from '../export/export_error.js';
import { readZip } from './zip.js';

const FIT = /\.fit$/i;
const ZIP = /\.zip$/i;

function isFitName(name) {
  return FIT.test(name) && !name.split('/').pop().startsWith('.');
}

async function zipFiles(file) {
  const files = await readZip(file.name, new Uint8Array(await file.arrayBuffer()), isFitName);
  if (files.length === 0) {
    throw new ExportError('emptyZip', { file: file.name });
  }
  return files;
}

async function fitFiles(file) {
  return [{ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }];
}

async function filesOf(file) {
  if (ZIP.test(file.name)) {
    return zipFiles(file);
  }
  if (FIT.test(file.name)) {
    return fitFiles(file);
  }
  throw new ExportError('notFitOrZip', { file: file.name });
}

/** Every FIT file of the chosen files, zips opened; each file needs only name and arrayBuffer(). */
export async function fitInputs(files) {
  const groups = await Promise.all([...files].map(filesOf));
  return groups.flat();
}
