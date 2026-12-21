// The match page: the charts and their details, with the real browser.
import { ReportCharts } from './report_charts.js';
import { TipBinder } from './tip_binder.js';

new ReportCharts({ document, window }).start();
new TipBinder({ document, window }).start();
