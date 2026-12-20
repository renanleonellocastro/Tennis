// The second serve and the return, right after the serve: how many second serves each player hit, how many went
// in, the points won on them and the double faults, then the points won returning the first and the second serve.
// Both cards show whenever anyone hit a second serve; a rate over very few serves carries a small sample tag.
import { hasSecondServes, isSmallSample, returnFacts, secondServeFacts } from '../../report/second_serve.js';
import { CLASS_OF } from '../context.js';
import { joined } from '../html.js';
import { card } from './card.js';
import { ballMeter, fact, partsText, playerColumns, rateText, stat } from './parts.js';

const SERVE_RATES = Object.freeze(['inside', 'won', 'doubleFaults']);
const RETURN_RATES = Object.freeze(['first', 'second']);
const METER_CLASS = Object.freeze({ doubleFaults: 'df' });

function sampleTag(ctx, tally) {
  return isSmallSample(tally) ? `<span class="sample">${ctx.t.smallSample}</span>` : '';
}

function rateStat(ctx, key, { label, tally, meterClass, tag = '' }) {
  const extra = ballMeter(tally.value, meterClass ?? CLASS_OF[key], label);
  return stat({ label: label + tag, value: rateText(ctx, tally), className: CLASS_OF[key], parts: partsText(tally), extra });
}

function serveColumn(ctx, key) {
  const facts = secondServeFacts(ctx.report.statistics, key);
  const labels = ctx.t.secondServe;
  const head = `<div class="facts">${fact(facts.won.of, labels.hit(facts.won.of), CLASS_OF[key])}${sampleTag(ctx, facts.won)}</div>`;
  const rates = (name) => rateStat(ctx, key, { label: labels[name], tally: facts[name], meterClass: METER_CLASS[name] });
  return head + joined(SERVE_RATES, rates);
}

function returnColumn(ctx, key) {
  const facts = returnFacts(ctx.report.statistics, key);
  const rates = (name) => rateStat(ctx, key, { label: ctx.t.returnRates[name], tally: facts[name], tag: sampleTag(ctx, facts[name]) });
  return joined(RETURN_RATES, rates);
}

export function secondServeSection(ctx) {
  if (!hasSecondServes(ctx.report.statistics)) {
    return '';
  }
  return card({ id: 'second-serve', title: ctx.t.secondServeTitle, body: playerColumns(ctx, (key) => serveColumn(ctx, key)) });
}

export function returnSection(ctx) {
  if (!hasSecondServes(ctx.report.statistics)) {
    return '';
  }
  return card({ id: 'return', title: ctx.t.returnTitle, hint: ctx.t.returnHint, body: playerColumns(ctx, (key) => returnColumn(ctx, key)) });
}
