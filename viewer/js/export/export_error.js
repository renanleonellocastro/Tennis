/**
 * A file that cannot be read or that does not follow docs/DATA_FORMAT.md. The code names the problem and the
 * details fill the message, so the page can say it in the language of the player.
 */
export class ExportError extends Error {
  constructor(code, details = {}) {
    super(`${code} ${JSON.stringify(details)}`);
    this.code = code;
    this.details = details;
  }
}
