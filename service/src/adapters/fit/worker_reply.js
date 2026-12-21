// What the parsing worker sends back: the snapshot, or the code and details of why the files could not be read.
import { ExportError } from '../../../../viewer/js/export/export_error.js';
import { readSnapshot } from './snapshot_reader.js';

function errorReply(error) {
  if (error instanceof ExportError) {
    return { error: { code: error.code, details: error.details } };
  }
  return { error: { code: 'unexpected', details: {} } };
}

export async function replyFor(files) {
  try {
    return { snapshot: await readSnapshot(files) };
  } catch (error) {
    return errorReply(error);
  }
}
