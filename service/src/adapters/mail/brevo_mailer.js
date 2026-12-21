// Sends through the transactional email API of Brevo (free plan: 300 emails a day), the provider the other personal
// systems use. The API key comes from the environment only.
import { MailError } from './mail_error.js';

const ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export class BrevoMailer {
  constructor({ apiKey, from, fetch }) {
    this.apiKey = apiKey;
    this.from = from;
    this.fetch = fetch;
  }

  async send(message) {
    const response = await this.fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'api-key': this.apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(this.payloadOf(message)),
    });
    if (!response.ok) {
      throw new MailError(`Brevo answered ${response.status}`);
    }
  }

  payloadOf(message) {
    const html = message.html === undefined ? {} : { htmlContent: message.html };
    return { sender: { email: this.from, name: 'Tennis Stats' }, to: [{ email: message.to }], subject: message.subject, textContent: message.text, ...html };
  }
}
