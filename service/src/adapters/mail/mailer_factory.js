// Picks the email sender the settings name: console and file for development, Brevo for the real service.
import { ConfigError } from '../../config/config_error.js';
import { BrevoMailer } from './brevo_mailer.js';
import { ConsoleMailer } from './console_mailer.js';
import { FileMailer } from './file_mailer.js';

function brevoMailer(mail, edges) {
  if (!mail.brevoApiKey || !mail.from) {
    throw new ConfigError('the Brevo mailer needs BREVO_API_KEY and TENNIS_STATS_MAIL_FROM');
  }
  return new BrevoMailer({ apiKey: mail.brevoApiKey, from: mail.from, fetch: edges.fetch });
}

const MAILERS = Object.freeze({
  console: (mail, edges) => new ConsoleMailer(edges.log),
  file: (mail, edges) => new FileMailer(mail.directory, edges.clock),
  brevo: brevoMailer,
});

/** `edges` holds what the senders reach outside: { log, clock, fetch }. */
export function createMailer(mail, edges) {
  const create = MAILERS[mail.kind];
  if (create === undefined) {
    throw new ConfigError(`unknown TENNIS_STATS_MAILER ${mail.kind}`);
  }
  return create(mail, edges);
}
