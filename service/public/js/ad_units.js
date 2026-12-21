// Asks AdSense to fill each ad unit of the page. This file is only loaded after the person accepted ads.
export class AdUnits {
  constructor({ document, window }) {
    this.document = document;
    this.window = window;
  }

  start() {
    this.window.adsbygoogle = this.window.adsbygoogle ?? [];
    this.document.querySelectorAll('ins.adsbygoogle').forEach(() => this.window.adsbygoogle.push({}));
  }
}
