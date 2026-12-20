// The share link: the snapshot and the two names, compressed into the fragment of the address (the part after #).
// A browser never sends the fragment to the server, so the match travels only inside the link itself. The link also
// carries the language it was made in, so it opens in that language; links made before it have none.
import { LANGUAGES } from '../i18n/languages.js';
import { SNAPSHOT_VERSION } from './snapshot.js';

export const FRAGMENT_PREFIX = '#r=';
const FORMAT = 'deflate-raw';
const KINDS = new Set(['match', 'practice']);

/** Deltas instead of times and positions: neighbors are close, so the text compresses far better. */
function deltas(values) {
  return values.map((value, index) => (index === 0 ? value : value - values[index - 1]));
}

function sums(values) {
  let running = 0;
  return values.map((value) => (running += value));
}

function columns(rows, width) {
  return Array.from({ length: width }, (_, column) => deltas(rows.map((row) => row[column])));
}

function rowsOf(packed) {
  const restored = packed.map(sums);
  return (restored[0] ?? []).map((_, index) => restored.map((column) => column[index]));
}

function packed(snapshot, names, language) {
  const track = snapshot.track === null ? null : columns(snapshot.track, 3);
  return { ...snapshot, names, lang: language, hr: columns(snapshot.hr, 2), track };
}

/** The language of a link, or null for a link without one or with one this page does not have. */
function languageOf(payload) {
  return Object.hasOwn(LANGUAGES, payload.lang ?? '') ? payload.lang : null;
}

function unpacked(payload) {
  const { names, lang, ...snapshot } = payload;
  const track = payload.track === null ? null : rowsOf(payload.track);
  return { snapshot: { ...snapshot, hr: rowsOf(payload.hr), track }, names, language: languageOf(payload) };
}

async function transformed(bytes, stream) {
  const piped = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(piped).arrayBuffer());
}

function toBase64Url(bytes) {
  const text = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/** The fragment that carries a report, for example #r=7VhNb9w2EP0r. */
export async function encodeShare(snapshot, names, language) {
  const json = new TextEncoder().encode(JSON.stringify(packed(snapshot, names, language)));
  return FRAGMENT_PREFIX + toBase64Url(await transformed(json, new CompressionStream(FORMAT)));
}

function isValid(payload) {
  const hasNames = Array.isArray(payload?.names) && payload.names.length === 2;
  return hasNames && payload.v === SNAPSHOT_VERSION && KINDS.has(payload.kind) && Array.isArray(payload.hr);
}

/** The snapshot, names and language of a fragment; null when the address holds no report. Throws on a damaged link. */
export async function decodeShare(fragment) {
  if (!fragment.startsWith(FRAGMENT_PREFIX)) {
    return null;
  }
  const bytes = await transformed(fromBase64Url(fragment.slice(FRAGMENT_PREFIX.length)), new DecompressionStream(FORMAT));
  const payload = JSON.parse(new TextDecoder().decode(bytes));
  if (!isValid(payload)) {
    throw new Error('the link does not hold a report of this version');
  }
  return unpacked(payload);
}
