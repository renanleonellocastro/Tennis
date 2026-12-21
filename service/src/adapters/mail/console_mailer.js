// For development: the message is written to the log instead of being sent, so the sign in link can be copied.
export class ConsoleMailer {
  constructor(log) {
    this.log = log;
  }

  async send(message) {
    this.log(`Email to ${message.to}: ${message.subject}\n${message.text}`);
  }
}
