// The floating box that tells the details of a chart element, near the pointer or the focused element.
const GAP = 12;
const EDGE = 8;

export class TipView {
  constructor(box, window) {
    this.box = box;
    this.window = window;
  }

  show(target, pointer) {
    this.box.innerHTML = target.getAttribute('data-tip');
    this.box.hidden = false;
    const anchor = pointer ? { x: pointer.clientX, y: pointer.clientY } : this.centerOf(target);
    this.place(anchor);
  }

  centerOf(target) {
    const rect = target.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top };
  }

  /** Above the anchor when there is room, else below it, and always inside the window. */
  place({ x, y }) {
    const { offsetWidth: width, offsetHeight: height } = this.box;
    const left = Math.min(Math.max(EDGE, x - width / 2), this.window.innerWidth - width - EDGE);
    const top = y - height - GAP < EDGE ? y + GAP : y - height - GAP;
    this.box.style.left = `${Math.round(left)}px`;
    this.box.style.top = `${Math.round(top)}px`;
  }

  hide() {
    this.box.hidden = true;
  }
}
