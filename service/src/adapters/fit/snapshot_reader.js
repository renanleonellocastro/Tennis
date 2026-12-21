// Reads uploaded files with the very code of the web viewer (viewer/js), so the saved report is the one the viewer
// would show for the same files.
import { ExportError } from '../../../../viewer/js/export/export_error.js';
import { exportFiles } from '../../../../viewer/js/export/exporter.js';
import { fitInputs } from '../../../../viewer/js/files/inputs.js';
import { makeSnapshot } from '../../../../viewer/js/report/snapshot.js';

function fileLike({ name, bytes }) {
  return { name, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}

/** The snapshot of one activity read from these files; throws ExportError when they hold none. */
export async function readSnapshot(files) {
  const snapshot = makeSnapshot(exportFiles(await fitInputs(files.map(fileLike))));
  if (snapshot === null) {
    throw new ExportError('otherApp');
  }
  return snapshot;
}
