// What a person does in the browser, step by step, shared by the browser tests and the screenshots.
import { fileURLToPath } from 'node:url';

export const FIXTURES = Object.freeze(['match_1.fit', 'match_2.fit', 'match_3.fit', 'practice.fit', 'match_4.zip']);
const fixturePath = (name) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

export async function signIn(page, service, email) {
  await page.goto(`${service.baseUrl}/login`);
  await page.fill('#email', email);
  await page.click('main button[type=submit]');
  await page.waitForSelector('main .notice, main b');
  await page.goto(await service.lastLink());
  await page.click('main button[type=submit]');
  await page.waitForLoadState();
}

export async function welcome(page, { name = 'Ana', health = true } = {}) {
  await page.fill('#name', name);
  await page.check('input[name=terms]');
  if (health) {
    await page.check('input[name=health]');
  }
  await page.click('main button[type=submit]');
  await page.waitForURL(/\/upload$/);
}

export async function uploadAll(page, opponent = 'Bia') {
  await page.setInputFiles('#files', FIXTURES.map(fixturePath));
  await page.fill('#opponent', opponent);
  await page.click('main form[data-upload] button[type=submit]');
  await page.waitForURL(/\/history\?saved=5$/);
}

export async function signUp(page, service, email = 'ana@example.com') {
  await signIn(page, service, email);
  await welcome(page);
}
