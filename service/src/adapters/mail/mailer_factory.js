// Picks the email sender the settings name: console and file for development, Gmail (or another SMTP server) or
// Brevo for the real service.
import { ConfigError } from '../../config/config_error.js';
import { BrevoMailer } from './brevo_mailer.js';
import { ConsoleMailer } from './console_mailer.js';
import { FileMailer } from './file_mailer.js';
import { SmtpMailer } from './smtp_mailer.js';

function brevoMailer(mail, edges) {
  if (!mail.brevoApiKey || !mail.from) {
    throw new ConfigError('the Brevo mailer needs BREVO_API_KEY and TENNIS_STATS_MAIL_FROM');
  }
  return new BrevoMailer({ apiKey: mail.brevoApiKey, from: mail.from, fetch: edges.fetch });
}

function smtpMailer(mail, edges) {
  if (!mail.smtp.user || !mail.smtp.password || !mail.from) {
    throw new ConfigError('the SMTP mailer needs SMTP_USER, SMTP_PASSWORD and TENNIS_STATS_MAIL_FROM');
  }
  return new SmtpMailer({ ...mail.smtp, from: mail.from }, { clock: edges.clock, log: edges.log });
}

const MAILERS = Object.freeze({
  console: (mail, edges) => new ConsoleMailer(edges.log),
  file: (mail, edges) => new FileMailer(mail.directory, edges.clock),
  brevo: brevoMailer,
  gmail: smtpMailer,
  smtp: smtpMailer,
});

/** `edges` holds what the senders reach outside: { log, clock, fetch }. */
export function createMailer(mail, edges) {
  const create = MAILERS[mail.kind];
  if (create === undefined) {
    throw new ConfigError(`unknown TENNIS_STATS_MAILER ${mail.kind}`);
  }
  return create(mail, edges);
}
