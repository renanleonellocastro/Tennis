// The light and dark button of the top bar, with the saved choice and the rule of the web viewer: the system setting
// until the person picks one. It keeps its own small storage wrapper, because importing the viewer's app module would
// load the whole viewer on every page.
const THEME_KEY = 'tennis-viewer-theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const THEMES = Object.freeze({ light: 'light', dark: 'dark' });

export class ThemeSwitch {
  constructor({ document, window, storage }) {
    this.document = document;
    this.window = window;
    this.storage = storage;
  }

  start() {
    this.apply(this.readChoice());
    this.button = this.document.getElementById('theme-button');
    this.button.addEventListener('click', () => this.toggle());
    this.label();
  }

  /** Private windows may refuse the storage; the page works without it. */
  readChoice() {
    try {
      return this.storage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  }

  saveChoice(theme) {
    try {
      this.storage.setItem(THEME_KEY, theme);
    } catch {
      // The choice then lasts only for this page.
    }
  }

  current() {
    const chosen = this.document.documentElement.dataset.theme;
    return chosen || (this.window.matchMedia(DARK_QUERY).matches ? THEMES.dark : THEMES.light);
  }

  apply(theme) {
    if (Object.hasOwn(THEMES, theme ?? '')) {
      this.document.documentElement.dataset.theme = theme;
    }
  }

  /** The button names the theme it switches to. */
  label() {
    const next = this.current() === THEMES.dark ? THEMES.light : THEMES.dark;
    this.button.textContent = this.button.dataset[next];
  }

  toggle() {
    const next = this.current() === THEMES.dark ? THEMES.light : THEMES.dark;
    this.apply(next);
    this.saveChoice(next);
    this.label();
  }
}
