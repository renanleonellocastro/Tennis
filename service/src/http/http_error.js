/** A request the service answers with an error page of this status; the code names the text that explains it. */
export class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
