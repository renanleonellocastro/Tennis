// Every page: the theme button, with the real browser.
import { ThemeSwitch } from './theme_switch.js';

new ThemeSwitch({ document, window, storage: window.localStorage }).start();
