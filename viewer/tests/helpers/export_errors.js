// Matches the ExportError a refused input must raise, by its code.
import { ExportError } from '../../js/export/export_error.js';

/** A validation function for assert.throws and assert.rejects: an ExportError with this code. */
export function exportErrorWithCode(code) {
  return (error) => error instanceof ExportError && error.code === code;
}
