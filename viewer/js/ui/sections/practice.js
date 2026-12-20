// The blocks of a practice: one bar for each block with its hits and misses, then the totals.
import { minutesAndSeconds } from '../format.js';
import { joined } from '../html.js';

const PERCENT = 100;

function percentText(percent) {
  return percent === null ? '' : `${percent}%`;
}

function blockBar(block, largest, t) {
  const width = (count) => ((count / largest) * PERCENT).toFixed(1);
  const label = t.blockLabel({ number: block.number, hits: block.hits, misses: block.misses, percent: percentText(block.successPercent) });
  const meta = block.durationSeconds === null ? '' : `<small>${t.blockMeta(minutesAndSeconds(block.durationSeconds))}</small>`;
  const bars = `<span class="e-winner" style="width:${width(block.hits)}%">${block.hits || ''}</span><span class="e-net" style="width:${width(block.misses)}%">${block.misses || ''}</span>`;
  return `<div class="block" role="group" aria-label="${label}"><div class="lab">${t.blockName(block.number)}${meta}</div><div class="stack" aria-hidden="true">${bars}</div><div class="num rate">${percentText(block.successPercent)}</div></div>`;
}

function totalsTable({ t, report }) {
  const { totals } = report;
  const cells = [[t.hits, totals.hits], [t.misses, totals.misses], [t.shots, totals.shots], [t.successRate, percentText(totals.successPercent)]];
  return `<div class="facts">${joined(cells, ([label, value]) => `<div class="fact"><div class="num">${value}</div><div>${label}</div></div>`)}</div>`;
}

export function practiceSection(ctx) {
  const { t, report } = ctx;
  const largest = Math.max(1, ...report.blocks.map((block) => block.shots));
  const keys = `<div class="keys"><span><b class="e-winner"></b>${t.hits}</span><span><b class="e-net"></b>${t.misses}</span></div>`;
  const blocks = joined(report.blocks, (block) => blockBar(block, largest, t));
  return `<section class="band" id="blocks"><div class="in"><h2>${t.practiceBlocksTitle}</h2><p class="sub">${t.practiceBlocksLead}</p>${totalsTable(ctx)}<div class="blocks">${blocks}</div>${keys}</div></section>`;
}
