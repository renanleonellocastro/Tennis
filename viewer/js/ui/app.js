// The page itself: it keeps what the person chose, draws the landing or the report and answers every event.
// The browser (document, window, storage, clipboard) is passed in, so tests run it on a small fake.
import { ExportError } from '../export/export_error.js';
import { exportFiles } from '../export/exporter.js';
import { fitInputs } from '../files/inputs.js';
import { LANGUAGES, otherLanguage, pickLanguage } from '../i18n/languages.js';
import { buildReport } from '../report/model.js';
import { decodeShare, encodeShare, FRAGMENT_PREFIX } from '../report/share.js';
import { makeSnapshot } from '../report/snapshot.js';
import { CHARTS, chartId } from './charts.js';
import { makeContext } from './context.js';
import { reportHtml } from './page.js';
import { COURT_MODES } from './sections/court.js';
import { landingSection } from './sections/landing.js';
import { namesSection } from './sections/names.js';
import { shareSection } from './sections/share.js';
import { TipView } from './tips.js';

export const STORAGE_KEYS = Object.freeze({ language: 'tennis-viewer-language', theme: 'tennis-viewer-theme' });
const THEMES = Object.freeze({ light: 'light', dark: 'dark' });
const DARK_QUERY = '(prefers-color-scheme: dark)';
const SOURCE_URL = 'https://github.com/renanleonellocastro/Tennis';

/** A storage that never throws: private windows may refuse it, and the page works without it. */
export function safeStorage(storage) {
  return { get: (key) => readItem(storage, key), set: (key, value) => writeItem(storage, key, value) };
}

function readItem(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Nothing to do: the choice only lasts for this visit.
  }
}

async function snapshotOf(files) {
  const snapshot = makeSnapshot(exportFiles(await fitInputs(files)));
  if (snapshot === null) {
    throw new ExportError('otherApp');
  }
  return snapshot;
}

function errorOf(error) {
  return error instanceof ExportError ? error : new ExportError('unexpected');
}

export class ViewerApp {
  constructor({ document, window, storage, clipboard }) {
    this.document = document;
    this.window = window;
    this.storage = safeStorage(storage);
    this.clipboard = clipboard;
    this.tips = new TipView(document.getElementById('tip'), window);
    this.state = { language: pickLanguage(this.storage.get(STORAGE_KEYS.language), window.navigator.languages ?? []), names: ['', ''], snapshot: null, report: null, courtMode: COURT_MODES.folded, error: null, isBusy: false, link: null };
  }

  get texts() {
    return LANGUAGES[this.state.language];
  }

  element(id) {
    return this.document.getElementById(id);
  }

  async start() {
    this.applyTheme(this.storage.get(STORAGE_KEYS.theme));
    this.listen();
    await this.openFragment(this.window.location.hash);
    this.render();
  }

  listen() {
    const on = (target, type, handler) => target.addEventListener(type, (event) => handler.call(this, event));
    on(this.document, 'click', this.onClick);
    on(this.document, 'input', this.onInput);
    on(this.document, 'change', this.onChange);
    on(this.document, 'keydown', this.onKeyDown);
    on(this.document, 'dragover', this.onDragOver);
    on(this.document, 'drop', this.onDrop);
    on(this.document, 'pointerover', this.onPointerOver);
    on(this.document, 'focusin', this.onFocusIn);
    on(this.window, 'resize', this.drawCharts);
    on(this.window, 'hashchange', this.onHashChange);
  }

  /** A shared link opens straight into its report; a damaged one shows why on the landing. */
  async openFragment(fragment) {
    try {
      const shared = await decodeShare(fragment);
      if (shared !== null) {
        this.show(shared.snapshot, shared.names);
      }
    } catch {
      this.state.error = new ExportError('badLink');
    }
  }

  async onHashChange() {
    if (this.window.location.hash.startsWith(FRAGMENT_PREFIX) && this.state.link === null) {
      await this.openFragment(this.window.location.hash);
      this.render();
    }
  }

  show(snapshot, names) {
    this.state = { ...this.state, snapshot, report: buildReport(snapshot), names: [...names], error: null, link: null, courtMode: COURT_MODES.folded };
  }

  async openFiles(files) {
    this.state = { ...this.state, isBusy: true, error: null };
    this.render();
    try {
      this.show(await snapshotOf(files), this.state.names);
      this.window.history.replaceState(null, '', this.window.location.pathname);
    } catch (error) {
      this.state.error = errorOf(error);
    }
    this.state.isBusy = false;
    this.render();
  }

  context() {
    return makeContext({ report: this.state.report, language: this.state.language, names: this.state.names, courtMode: this.state.courtMode });
  }

  render() {
    this.renderChrome();
    this.tips.hide();
    if (this.state.report === null) {
      this.renderLanding();
      return;
    }
    this.element('landing').innerHTML = '';
    this.element('names').innerHTML = namesSection(this.texts, this.state.names, this.state.report.kind === 'match');
    this.renderReport();
  }

  renderChrome() {
    const t = this.texts;
    const root = this.document.documentElement;
    root.lang = t.htmlLang;
    this.document.title = t.appTitle;
    this.element('skip').textContent = t.skipToReport;
    this.renderToolbar(t);
    this.element('footer').innerHTML = `<div class="in"><p>${t.footer}</p><p><a href="${SOURCE_URL}">${t.sourceLink}</a></p></div>`;
  }

  renderToolbar(t) {
    const language = this.element('language-button');
    language.textContent = t.switchLanguage;
    language.setAttribute('aria-label', t.switchLanguageLabel);
    language.setAttribute('lang', LANGUAGES[otherLanguage(this.state.language)].htmlLang);
    const theme = this.element('theme-button');
    const next = this.currentTheme() === THEMES.dark ? THEMES.light : THEMES.dark;
    theme.textContent = next === THEMES.dark ? t.themeDark : t.themeLight;
    theme.setAttribute('aria-label', t.themeLabel(theme.textContent));
  }

  renderLanding() {
    this.element('landing').innerHTML = landingSection(this.texts, this.state);
    this.element('names').innerHTML = '';
    this.element('report').innerHTML = '';
    this.element('share').innerHTML = '';
  }

  renderReport() {
    const ctx = this.context();
    this.element('report').innerHTML = reportHtml(ctx);
    this.element('share').innerHTML = shareSection(ctx, this.state.link);
    this.drawCharts();
  }

  drawCharts() {
    if (this.state.report === null) {
      return;
    }
    const ctx = this.context();
    for (const [name, draw] of Object.entries(CHARTS)) {
      const box = this.element(chartId(name));
      if (box && box.clientWidth > 0) {
        box.innerHTML = draw(ctx, box.clientWidth);
      }
    }
  }

  currentTheme() {
    const chosen = this.document.documentElement.dataset.theme;
    if (chosen) {
      return chosen;
    }
    return this.window.matchMedia(DARK_QUERY).matches ? THEMES.dark : THEMES.light;
  }

  applyTheme(theme) {
    if (Object.hasOwn(THEMES, theme ?? '')) {
      this.document.documentElement.dataset.theme = theme;
    }
  }

  onClick(event) {
    const actionTarget = event.target.closest('[data-action]');
    if (actionTarget) {
      return this.actions[actionTarget.dataset.action].call(this, actionTarget);
    }
    this.showTipOf(event.target, null);
    return undefined;
  }

  get actions() {
    return ACTIONS;
  }

  toggleLanguage() {
    this.state.language = otherLanguage(this.state.language);
    this.storage.set(STORAGE_KEYS.language, this.state.language);
    this.render();
  }

  toggleTheme() {
    const next = this.currentTheme() === THEMES.dark ? THEMES.light : THEMES.dark;
    this.applyTheme(next);
    this.storage.set(STORAGE_KEYS.theme, next);
    this.renderChrome();
    this.drawCharts();
  }

  async createLink() {
    const fragment = await encodeShare(this.state.snapshot, this.state.names);
    const { origin, pathname } = this.window.location;
    this.state.link = `${origin}${pathname}${fragment}`;
    this.window.history.replaceState(null, '', `${pathname}${fragment}`);
    this.element('share').innerHTML = shareSection(this.context(), this.state.link);
  }

  async copyLink() {
    const status = this.element('copy-status');
    try {
      await this.clipboard.writeText(this.state.link);
      status.textContent = this.texts.copied;
    } catch {
      this.element('share-link').select();
      status.textContent = this.texts.copyFailed;
    }
  }

  setCourtMode(button) {
    this.state.courtMode = button.dataset.mode;
    this.renderReport();
  }

  openAnother() {
    this.state = { ...this.state, snapshot: null, report: null, link: null, error: null };
    this.window.history.replaceState(null, '', this.window.location.pathname);
    this.render();
  }

  /** A changed name changes the report and makes any link made before it stale. */
  onInput(event) {
    const index = event.target.dataset?.name;
    if (index === undefined) {
      return;
    }
    this.state.names[Number(index)] = event.target.value;
    this.state.link = null;
    this.renderReport();
  }

  onChange(event) {
    if (event.target.id === 'file-input' && event.target.files.length > 0) {
      return this.openFiles(event.target.files);
    }
    return undefined;
  }

  /** The drop zone is a label, so Enter and Space open the file picker as a click would. */
  onKeyDown(event) {
    const isActivation = event.key === 'Enter' || event.key === ' ';
    if (isActivation && event.target.closest('[data-drop]')) {
      event.preventDefault();
      this.element('file-input').click();
    }
    if (event.key === 'Escape') {
      this.tips.hide();
    }
  }

  onDragOver(event) {
    event.preventDefault();
  }

  onDrop(event) {
    event.preventDefault();
    const files = event.dataTransfer?.files ?? [];
    return files.length > 0 ? this.openFiles(files) : undefined;
  }

  onPointerOver(event) {
    this.showTipOf(event.target, event);
  }

  onFocusIn(event) {
    this.showTipOf(event.target, null);
  }

  showTipOf(target, pointer) {
    const tipTarget = target.closest?.('[data-tip]');
    if (tipTarget) {
      this.tips.show(tipTarget, pointer);
    } else {
      this.tips.hide();
    }
  }
}

const ACTIONS = Object.freeze({
  language: ViewerApp.prototype.toggleLanguage,
  theme: ViewerApp.prototype.toggleTheme,
  share: ViewerApp.prototype.createLink,
  'copy-link': ViewerApp.prototype.copyLink,
  'court-mode': ViewerApp.prototype.setCourtMode,
  'open-another': ViewerApp.prototype.openAnother,
});
