// The settings of the service, read once from the environment: the only place secrets come from.
import { ConfigError } from './config_error.js';

const MIN_SECRET_LENGTH = 32;
const DEFAULT_PORT = '8080';
const DEFAULT_BASE_URL = 'http://localhost:8080';

function setting(env, name, fallback = '') {
  return (env[name] ?? '').trim() || fallback;
}

function secretOf(env) {
  const secret = setting(env, 'TENNIS_STATS_SECRET');
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new ConfigError(`TENNIS_STATS_SECRET must have at least ${MIN_SECRET_LENGTH} characters`);
  }
  return secret;
}

function networkOf(env) {
  const baseUrl = new URL(setting(env, 'TENNIS_STATS_BASE_URL', DEFAULT_BASE_URL));
  return {
    host: setting(env, 'TENNIS_STATS_HOST', '127.0.0.1'),
    port: Number(setting(env, 'TENNIS_STATS_PORT', DEFAULT_PORT)),
    baseUrl: baseUrl.origin,
    isSecure: baseUrl.protocol === 'https:',
    trustsProxy: setting(env, 'TENNIS_STATS_TRUST_PROXY') === 'true',
  };
}

/** Gmail over implicit TLS unless told otherwise. App passwords are shown in groups of four, so spaces are dropped. */
function smtpOf(env) {
  return Object.freeze({
    host: setting(env, 'SMTP_HOST', 'smtp.gmail.com'),
    port: Number(setting(env, 'SMTP_PORT', '465')),
    user: setting(env, 'SMTP_USER'),
    password: setting(env, 'SMTP_PASSWORD').replace(/\s+/g, ''),
  });
}

function mailOf(env) {
  return Object.freeze({
    kind: setting(env, 'TENNIS_STATS_MAILER', 'console'),
    directory: setting(env, 'TENNIS_STATS_MAIL_DIRECTORY', 'data/mail'),
    from: setting(env, 'TENNIS_STATS_MAIL_FROM'),
    brevoApiKey: setting(env, 'BREVO_API_KEY'),
    smtp: smtpOf(env),
  });
}

/** Ads stay off, with nothing shown, until both the publisher id and the ad unit are set. */
function adsOf(env) {
  const client = setting(env, 'TENNIS_STATS_ADSENSE_CLIENT');
  const slot = setting(env, 'TENNIS_STATS_ADSENSE_SLOT');
  return client && slot ? Object.freeze({ client, slot }) : null;
}

function operatorOf(env) {
  return Object.freeze({ name: setting(env, 'TENNIS_STATS_OPERATOR_NAME'), email: setting(env, 'TENNIS_STATS_CONTACT_EMAIL') });
}

export function loadConfig(env) {
  return Object.freeze({
    ...networkOf(env),
    databasePath: setting(env, 'TENNIS_STATS_DATABASE', 'data/tennis-stats.sqlite'),
    secret: secretOf(env),
    mail: mailOf(env),
    ads: adsOf(env),
    operator: operatorOf(env),
  });
}
