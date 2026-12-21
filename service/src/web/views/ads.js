// One ad unit of AdSense, shown only when the service has a publisher id and the person accepted ads. It sits
// between parts of a page, never inside a card of the report.
import { escapeHtml } from './html.js';

const LOADER = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

export function adsActive(view) {
  return view.ads !== null && view.adsChoice === 'granted';
}

export function adLoaderTags(view) {
  const client = escapeHtml(view.ads.client);
  return `<script async src="${LOADER}?client=${client}" crossorigin="anonymous"></script><script type="module" src="/static/js/ads_main.js"></script>`;
}

export function adSlot(view) {
  if (!adsActive(view)) {
    return '';
  }
  const { client, slot } = view.ads;
  const unit = `<ins class="adsbygoogle" style="display:block" data-ad-client="${escapeHtml(client)}" data-ad-slot="${escapeHtml(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  return `<aside class="band ad" aria-label="${view.t.ads.label}"><div class="in">${unit}</div></aside>`;
}
