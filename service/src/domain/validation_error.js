/** Input the person gave that cannot be accepted; the code names the text that explains why, the details fill it. */
export class ValidationError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.code = code;
    this.details = details;
  }
}
