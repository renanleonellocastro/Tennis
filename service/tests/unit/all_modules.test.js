// Loads every module of the service, so the coverage report lists each file: a file no test loads would otherwise
// be missing from the report instead of failing it. The programs and page entries are started in their own tests.
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { test } from 'node:test';

const ROOTS = Object.freeze(['src', 'public/js']);
const STARTED_ELSEWHERE = /^src\/main\.js$|^src\/cli\/|_main\.js$|_worker\.js$/;

async function modulesOf(root) {
  const entries = await readdir(new URL(`../../${root}`, import.meta.url), { recursive: true });
  return entries.filter((path) => path.endsWith('.js')).map((path) => `${root}/${path}`);
}

test('every module of the service loads', async () => {
  const modules = (await Promise.all(ROOTS.map(modulesOf))).flat().filter((path) => !STARTED_ELSEWHERE.test(path));
  for (const path of modules) {
    assert.equal(typeof (await import(`../../${path}`)), 'object', path);
  }
  assert.ok(modules.length > 50);
});
