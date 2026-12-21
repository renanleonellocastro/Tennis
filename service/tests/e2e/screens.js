// Screenshots of the main pages on a 390 px wide phone, light and dark: node tests/e2e/screens.js <folder>.
// The data are the synthetic matches of tests/fixtures; the service runs with ads configured, so the ad choice
// banner shows on the first page (no ad loads: nobody accepts them here).
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { signIn, uploadAll, welcome } from './browser_steps.js';
import { ServiceProcess } from './service_process.js';

const ADS = Object.freeze({ TENNIS_STATS_ADSENSE_CLIENT: 'ca-pub-0000000000000000', TENNIS_STATS_ADSENSE_SLOT: '1234567890' });
const PUBLIC_PAGES = Object.freeze([['00-home-ad-choice', '/'], ['01-login', '/login'], ['09-privacy', '/privacy']]);

async function shoot(page, folder, name, scheme) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(folder, `${name}-${scheme}.png`), fullPage: true });
}

async function visit(page, service, folder, [name, path], scheme) {
  await page.goto(`${service.baseUrl}${path}`);
  await shoot(page, folder, name, scheme);
}

/** The pages of a member, with the paths of the saved matches known only after the upload. */
function memberPages(ids) {
  const [match] = ids;
  return [['04-history', '/history'], ['05-match', `/matches/${match}`], ['06-compare', `/compare?id=${ids[0]}&id=${ids[1]}&id=${ids[2]}`], ['07-account', '/account'], ['08-upload', '/upload']];
}

async function shootScheme(browser, service, folder, scheme) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: scheme });
  const page = await context.newPage();
  for (const entry of PUBLIC_PAGES) {
    await visit(page, service, folder, entry, scheme);
  }
  await page.click('aside.consent form:has(input[value=denied]) button');
  await signIn(page, service, `${scheme}@example.com`);
  await shoot(page, folder, '02-welcome', scheme);
  await welcome(page);
  await shoot(page, folder, '03-upload-empty', scheme);
  await uploadAll(page);
  const ids = await page.$$eval('input[name=id]', (inputs) => inputs.map((input) => input.value).reverse());
  for (const entry of memberPages(ids)) {
    await visit(page, service, folder, entry, scheme);
  }
  await context.close();
}

const folder = process.argv[2];
await mkdir(folder, { recursive: true });
const service = await ServiceProcess.start(ADS);
const browser = await chromium.launch();
try {
  for (const scheme of ['light', 'dark']) {
    await shootScheme(browser, service, folder, scheme);
  }
} finally {
  await browser.close();
  await service.stop();
}
