// Sends through an SMTP server over implicit TLS (port 465), such as Gmail with an app password, which delivers a sign
// in link in seconds. Node built ins only: the short SMTP dialog of RFC 5321 with AUTH PLAIN.
import { on } from 'node:events';
import { connect as connectTls } from 'node:tls';
import { MailError } from './mail_error.js';
import { mimeMessage } from './mime_message.js';

const CRLF = '\r\n';
const FINAL_LINE = /^\d{3}(?: |$)/;
const HELLO_NAME = 'tennis-stats.local';
const SENDER_NAME = 'Tennis Stats';
const TIMEOUT_MS = 20_000;

/** Splits the text read so far into complete replies (a reply ends at "250 text", not "250-text") and the rest. */
export function splitReplies(text) {
  const lines = text.split(CRLF);
  const replies = [];
  let start = 0;
  for (let index = 0; index < lines.length - 1; index += 1) {
    if (FINAL_LINE.test(lines[index])) {
      replies.push(lines.slice(start, index + 1).join('\n'));
      start = index + 1;
    }
  }
  return { replies, rest: lines.slice(start).join(CRLF) };
}

async function* repliesOf(socket) {
  let rest = '';
  for await (const [chunk] of on(socket, 'data', { close: ['end', 'close'] })) {
    const split = splitReplies(rest + chunk);
    rest = split.rest;
    yield* split.replies;
  }
}

class SmtpDialog {
  constructor(socket) {
    this.socket = socket;
    this.replies = repliesOf(socket);
  }

  async expect(codePrefix) {
    const { value, done } = await this.replies.next();
    if (done) {
      throw new MailError('the SMTP server closed the connection');
    }
    if (!value.startsWith(codePrefix)) {
      throw new MailError(`the SMTP server answered ${value}`);
    }
    return value;
  }

  command(line, codePrefix) {
    this.socket.write(`${line}${CRLF}`);
    return this.expect(codePrefix);
  }
}

/** The whole dialog, from the greeting to the reply that takes the message; a MailError on any other answer. */
async function deliver(dialog, { user, password, from }, to, data) {
  await dialog.expect('220');
  await dialog.command(`EHLO ${HELLO_NAME}`, '250');
  await dialog.command(`AUTH PLAIN ${Buffer.from(`\0${user}\0${password}`, 'utf8').toString('base64')}`, '235');
  await dialog.command(`MAIL FROM:<${from}>`, '250');
  await dialog.command(`RCPT TO:<${to}>`, '25');
  await dialog.command('DATA', '354');
  const accepted = await dialog.command(`${data.replace(/^\./gm, '..')}${CRLF}.`, '250');
  dialog.socket.write(`QUIT${CRLF}`);
  return accepted;
}

export class SmtpMailer {
  /** settings: { host, port, user, password, from }; edges: { clock, log, connect?, timeoutMs? } */
  constructor(settings, { clock, log, connect = connectTls, timeoutMs = TIMEOUT_MS }) {
    this.settings = settings;
    this.edges = { clock, log, connect, timeoutMs };
  }

  async send(message) {
    const socket = this.openSocket();
    try {
      const reply = await deliver(new SmtpDialog(socket), this.settings, message.to, this.dataOf(message));
      this.edges.log(`Email accepted by ${this.settings.host}: ${reply}`);
    } catch (error) {
      throw error instanceof MailError ? error : new MailError(`SMTP failed: ${error.message}`);
    } finally {
      socket.destroy();
    }
  }

  openSocket() {
    const { host, port } = this.settings;
    const socket = this.edges.connect({ host, port, servername: host });
    socket.setEncoding('utf8');
    socket.setTimeout(this.edges.timeoutMs, () => socket.destroy(new MailError('the SMTP server did not answer in time')));
    return socket;
  }

  dataOf(message) {
    const sender = { name: SENDER_NAME, address: this.settings.from };
    return mimeMessage({ sender, message, date: this.edges.clock.now() });
  }
}
