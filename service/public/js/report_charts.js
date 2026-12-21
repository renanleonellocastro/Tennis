// The charts of a saved report, drawn by the web viewer's own code into the boxes the server rendered, again
// whenever the width of the page changes.
import { buildReport } from '../../../viewer/js/report/model.js';
import { CHARTS, chartId } from '../../../viewer/js/ui/charts.js';
import { makeContext } from '../../../viewer/js/ui/context.js';

export class ReportCharts {
  constructor({ document, window }) {
    this.document = document;
    this.window = window;
  }

  start() {
    const data = JSON.parse(this.document.getElementById('report-data').textContent);
    this.context = makeContext({ report: buildReport(data.snapshot), language: data.language, names: data.names });
    this.draw();
    this.window.addEventListener('resize', () => this.draw());
  }

  draw() {
    for (const [name, draw] of Object.entries(CHARTS)) {
      const box = this.document.getElementById(chartId(name));
      if (box && box.clientWidth > 0) {
        box.innerHTML = draw(this.context, box.clientWidth);
      }
    }
  }
}
