// The details of a chart element, shown near the pointer or the focused element, as in the web viewer.
import { TipView } from '../../../viewer/js/ui/tips.js';

export class TipBinder {
  constructor({ document, window }) {
    this.document = document;
    this.tips = new TipView(document.getElementById('tip'), window);
  }

  start() {
    this.document.addEventListener('pointerover', (event) => this.showTipOf(event.target, event));
    this.document.addEventListener('focusin', (event) => this.showTipOf(event.target, null));
    this.document.addEventListener('click', (event) => this.showTipOf(event.target, null));
    this.document.addEventListener('keydown', (event) => this.hideOnEscape(event));
  }

  showTipOf(target, pointer) {
    const tipTarget = target.closest?.('[data-tip]');
    if (tipTarget) {
      this.tips.show(tipTarget, pointer);
    } else {
      this.tips.hide();
    }
  }

  hideOnEscape(event) {
    if (event.key === 'Escape') {
      this.tips.hide();
    }
  }
}
