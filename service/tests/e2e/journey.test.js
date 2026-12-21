// The whole service in a real headless browser, on a phone sized screen, with an accessibility check of each page.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';
import { signIn, signUp, uploadAll, welcome } from './browser_steps.js';
import { ServiceProcess } from './service_process.js';

const PHONE = Object.freeze({ viewport: { width: 390, height: 844 } });
const AXE_TAGS = Object.freeze(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);

let browser;
let service;
before(async () => {
  browser = await chromium.launch();
  service = await ServiceProcess.start();
});
after(async () => {
  await browser.close();
  await service.stop();
});

async function newPage(options = {}) {
  const context = await browser.newContext({ ...PHONE, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  return { page, errors };
}

async function assertAccessible(page, name) {
  const { violations } = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();
  assert.deepEqual(violations.map((violation) => `${violation.id}: ${violation.nodes[0].target}`), [], name);
}

test('a person signs up, saves matches, reads the history, a report and a comparison, and leaves', async () => {
  const { page, errors } = await newPage();
  await page.goto(service.baseUrl);
  await assertAccessible(page, 'home');
  await page.goto(`${service.baseUrl}/login`);
  await assertAccessible(page, 'login');
  await signIn(page, service, 'ana@example.com');
  await assertAccessible(page, 'welcome');
  await welcome(page);
  await assertAccessible(page, 'upload');
  await uploadAll(page);
  assert.equal(await page.locator('input[name=id]').count(), 5);
  assert.equal(await page.locator('.trend svg').count() > 0, true);
  await assertAccessible(page, 'history');
  await page.locator('input[name=id]').nth(0).check();
  await page.locator('input[name=id]').nth(1).check();
  await page.click('form[action="/compare"] button[type=submit]');
  await page.waitForURL(/\/compare\?/);
  assert.equal(await page.locator('table').count(), 1);
  await assertAccessible(page, 'compare');
  await page.goto(`${service.baseUrl}/history`);
  await page.locator('a[href^="/matches/"]').last().click();
  await page.waitForSelector('[id^="chart-"] svg');
  await assertAccessible(page, 'match');
  await page.goto(`${service.baseUrl}/account`);
  await assertAccessible(page, 'account');
  const download = page.waitForEvent('download');
  await page.click('a[href="/account/export"]');
  assert.equal((await download).suggestedFilename(), 'tennis-stats-data.json');
  await page.click('details.danger-zone summary');
  await page.check('input[name=confirm]');
  await page.click('form[action="/account/delete"] button[type=submit]');
  await page.waitForLoadState();
  await page.goto(`${service.baseUrl}/history`);
  assert.match(page.url(), /\/login$/);
  assert.deepEqual(errors, []);
});

test('a match is renamed and deleted from its page', async () => {
  const { page, errors } = await newPage();
  await signUp(page, service, 'bea@example.com');
  await uploadAll(page, '');
  await page.locator('a[href^="/matches/"]').first().click();
  await page.fill('#opponent', 'Carla');
  await page.click('form[action$="/opponent"] button[type=submit]');
  await page.waitForURL(/\?renamed$/);
  assert.equal(await page.inputValue('#opponent'), 'Carla');
  await page.click('details.danger-zone summary');
  await page.click('form[action$="/delete"] button[type=submit]');
  await page.waitForURL(/\/history\?deleted$/);
  assert.equal(await page.locator('input[name=id]').count(), 4);
  assert.deepEqual(errors, []);
});

test('the theme and the language switch and are remembered, in light and dark', async () => {
  const { page, errors } = await newPage({ colorScheme: 'dark' });
  await page.goto(`${service.baseUrl}/privacy`);
  await assertAccessible(page, 'privacy dark');
  await page.click('#theme-button');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  await page.click('a[href^="/language?to=pt"]');
  await page.waitForURL(/\/privacy$/);
  assert.equal(await page.getAttribute('html', 'lang'), 'pt-BR');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  await page.goto(`${service.baseUrl}/terms`);
  await assertAccessible(page, 'terms pt');
  assert.deepEqual(errors, []);
});

test('with an AdSense id, ads wait for consent and only then load', async () => {
  const ads = await ServiceProcess.start({ TENNIS_STATS_ADSENSE_CLIENT: 'ca-pub-0000000000000000', TENNIS_STATS_ADSENSE_SLOT: '1234567890' });
  try {
    await adsJourney(ads);
  } finally {
    await ads.stop();
  }
});

async function adsJourney(ads) {
  const { page } = await newPage();
  const adRequests = [];
  await page.route(/googlesyndication|adtrafficquality|doubleclick/, (route) => {
    adRequests.push(route.request().url());
    return route.abort();
  });
  await signUp(page, ads, 'ads@example.com');
  await page.goto(`${ads.baseUrl}/history`);
  await assertAccessible(page, 'consent banner');
  assert.equal(adRequests.length, 0);
  await page.click('aside.consent form:has(input[value=granted]) button');
  await page.waitForLoadState();
  await page.goto(`${ads.baseUrl}/history`);
  assert.equal(await page.locator('ins.adsbygoogle').count(), 1);
  assert.ok(adRequests.length > 0);
}
