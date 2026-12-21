// Keeps the messages instead of sending them, and finds the sign in link of the last one.
export class MemoryMailer {
  constructor() {
    this.messages = [];
  }

  async send(message) {
    this.messages.push(message);
  }

  lastLinkPath() {
    const link = /(https?:\/\/\S+)/.exec(this.messages.at(-1).text)[1];
    const url = new URL(link);
    return `${url.pathname}${url.search}`;
  }

  lastToken() {
    return new URL(/(https?:\/\/\S+)/.exec(this.messages.at(-1).text)[1]).searchParams.get('token');
  }
}
