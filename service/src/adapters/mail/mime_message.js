// Turns a message ({ to, subject, text, html? }) into the text an SMTP server takes: the headers and a plain text
// part, with an HTML alternative beside it when there is one. Bodies are base64, so every line stays short.
import { randomUUID } from 'node:crypto';

const CRLF = '\r\n';
const BASE64_LINE = /.{1,76}/g;
const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;

function base64Of(text) {
  return Buffer.from(text, 'utf8').toString('base64');
}

/** Header text as is when it is plain ASCII, otherwise as an RFC 2047 encoded word. */
export function headerText(text) {
  return PRINTABLE_ASCII.test(text) ? text : `=?UTF-8?B?${base64Of(text)}?=`;
}

function part(type, body) {
  const lines = base64Of(body).match(BASE64_LINE);
  return [`Content-Type: ${type}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', '', ...lines].join(CRLF);
}

function bodyOf(message) {
  if (message.html === undefined) {
    return part('text/plain', message.text);
  }
  const boundary = `tennis-stats-${randomUUID()}`;
  const parts = [part('text/plain', message.text), part('text/html', message.html)].map((each) => `--${boundary}${CRLF}${each}`);
  return [`Content-Type: multipart/alternative; boundary="${boundary}"`, '', ...parts, `--${boundary}--`].join(CRLF);
}

/** sender: { name, address }; date: when it is sent. */
export function mimeMessage({ sender, message, date }) {
  const domain = sender.address.split('@').at(-1);
  const headers = [
    `From: ${headerText(sender.name)} <${sender.address}>`,
    `To: <${message.to}>`,
    `Subject: ${headerText(message.subject)}`,
    `Date: ${date.toUTCString()}`,
    `Message-ID: <${randomUUID()}@${domain}>`,
    'MIME-Version: 1.0',
  ];
  return [...headers, bodyOf(message)].join(CRLF);
}
