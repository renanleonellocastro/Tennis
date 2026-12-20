// A very small stand in for the browser: enough of document, window, elements and events for the page glue.

const ATTRIBUTE_SELECTOR = /^\[([\w-]+)\]$/;

function datasetKey(attribute) {
  return attribute.replace(/^data-/, '').replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
}

export class FakeElement {
  constructor(id, attributes = {}) {
    this.id = id;
    this.innerHTML = '';
    this.textContent = '';
    this.value = '';
    this.hidden = false;
    this.style = {};
    this.dataset = {};
    this.attributes = new Map();
    this.parent = null;
    this.clientWidth = 0;
    this.offsetWidth = 100;
    this.offsetHeight = 40;
    this.files = [];
    this.clicks = 0;
    this.isSelected = false;
    Object.entries(attributes).forEach(([name, value]) => this.setAttribute(name, value));
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name.startsWith('data-')) {
      this.dataset[datasetKey(name)] = String(value);
    }
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  /** Only the [attribute] selectors the app uses. */
  closest(selector) {
    const [, attribute] = selector.match(ATTRIBUTE_SELECTOR);
    let element = this;
    while (element && !element.attributes.has(attribute)) {
      element = element.parent;
    }
    return element;
  }

  getBoundingClientRect() {
    return { left: 50, top: 300, width: 20, height: 20 };
  }

  click() {
    this.clicks += 1;
  }

  select() {
    this.isSelected = true;
  }
}

class EventTarget {
  constructor() {
    this.listeners = new Map();
  }

  addEventListener(type, listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  /** Runs every listener of the type and waits for the promises they return. */
  async dispatch(type, fields = {}) {
    const event = { type, isDefaultPrevented: false, preventDefault() { this.isDefaultPrevented = true; }, ...fields };
    await Promise.all((this.listeners.get(type) ?? []).map((listener) => listener(event)));
    return event;
  }
}

// The elements of index.html; any other element exists only while some written markup holds its id.
const PAGE_IDS = Object.freeze(['skip', 'language-button', 'theme-button', 'landing', 'names', 'report', 'share', 'footer', 'tip']);

export class FakeDocument extends EventTarget {
  /** Chart boxes (ids starting with chart-) get the given width, as a laid out page would give them. */
  constructor({ chartWidth = 0 } = {}) {
    super();
    this.chartWidth = chartWidth;
    this.documentElement = { lang: '', dataset: {} };
    this.title = '';
    this.page = new Map(PAGE_IDS.map((id) => [id, new FakeElement(id)]));
    this.written = new Map();
  }

  getElementById(id) {
    return this.page.get(id) ?? (this.isWritten(id) ? this.writtenElement(id) : null);
  }

  isWritten(id) {
    return [...this.page.values()].some((element) => element.innerHTML.includes(`id="${id}"`));
  }

  writtenElement(id) {
    if (!this.written.has(id)) {
      const element = new FakeElement(id);
      element.clientWidth = id.startsWith('chart-') ? this.chartWidth : 0;
      this.written.set(id, element);
    }
    return this.written.get(id);
  }
}

export class FakeWindow extends EventTarget {
  constructor({ languages = ['en-US'], hash = '', prefersDark = false } = {}) {
    super();
    this.navigator = { languages };
    this.location = { hash, origin: 'https://example.test', pathname: '/Tennis/' };
    this.history = { states: [], replaceState: (_state, _title, url) => this.history.states.push(url) };
    this.innerWidth = 390;
    this.prefersDark = prefersDark;
  }

  matchMedia() {
    return { matches: this.prefersDark };
  }
}

export class FakeStorage {
  constructor(items = {}) {
    this.items = new Map(Object.entries(items));
  }

  getItem(key) {
    return this.items.get(key) ?? null;
  }

  setItem(key, value) {
    this.items.set(key, value);
  }
}

export class FakeClipboard {
  constructor({ isAllowed = true } = {}) {
    this.isAllowed = isAllowed;
    this.text = null;
  }

  async writeText(text) {
    if (!this.isAllowed) {
      throw new Error('denied');
    }
    this.text = text;
  }
}
