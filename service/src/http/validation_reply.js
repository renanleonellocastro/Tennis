// A form with input that cannot be accepted is shown again with the reason; any other error goes on up.
import { ValidationError } from '../domain/validation_error.js';

export function replyToInvalid(error, render) {
  if (!(error instanceof ValidationError)) {
    throw error;
  }
  return render(error);
}

/** The words of a validation error in the language of the page. */
export function messageOf(view, error) {
  const text = view.t.errors[error.code];
  return typeof text === 'function' ? text(error.details) : text;
}
