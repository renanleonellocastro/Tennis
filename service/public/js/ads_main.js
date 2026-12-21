// Pages with ad units, with the real browser, only after the person accepted ads.
import { AdUnits } from './ad_units.js';

new AdUnits({ document, window }).start();
