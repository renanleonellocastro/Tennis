// Starts the page with the real browser.
import { ViewerApp } from './ui/app.js';

new ViewerApp({ document, window, storage: window.localStorage, clipboard: navigator.clipboard }).start();
