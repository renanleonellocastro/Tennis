// Writes small zip archives the way Garmin Connect "Export original" does, for the tests of the file readers.
const LOCAL_SIGNATURE = 0x04034b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
const VERSION = 20;
const NO_VALUE = 0;
export const STORED = 0;
export const DEFLATED = 8;
const BYTE_BITS = 8;

function littleEndian(value, size) {
  return Array.from({ length: size }, (_, index) => (value >>> (index * BYTE_BITS)) & 0xff);
}

const uint16 = (value) => littleEndian(value, 2);
const uint32 = (value) => littleEndian(value, 4);

function encoded(text) {
  return [...new TextEncoder().encode(text)];
}

function localHeader({ name, method, packed }) {
  const sizes = [...uint32(NO_VALUE), ...uint32(packed.length), ...uint32(packed.length)];
  const nameBytes = encoded(name);
  return [...uint32(LOCAL_SIGNATURE), ...uint16(VERSION), ...uint16(NO_VALUE), ...uint16(method), ...uint32(NO_VALUE), ...sizes,
    ...uint16(nameBytes.length), ...uint16(NO_VALUE), ...nameBytes];
}

function centralHeader({ name, method, packed }, localOffset) {
  const sizes = [...uint32(NO_VALUE), ...uint32(packed.length), ...uint32(packed.length)];
  const nameBytes = encoded(name);
  const lengths = [...uint16(nameBytes.length), ...uint16(NO_VALUE), ...uint16(NO_VALUE)];
  const attributes = [...uint16(NO_VALUE), ...uint16(NO_VALUE), ...uint32(NO_VALUE)];
  return [...uint32(CENTRAL_SIGNATURE), ...uint16(VERSION), ...uint16(VERSION), ...uint16(NO_VALUE), ...uint16(method),
    ...uint32(NO_VALUE), ...sizes, ...lengths, ...attributes, ...uint32(localOffset), ...nameBytes];
}

function endRecord(count, centralSize, centralOffset, comment) {
  const commentBytes = encoded(comment);
  return [...uint32(END_SIGNATURE), ...uint16(NO_VALUE), ...uint16(NO_VALUE), ...uint16(count), ...uint16(count),
    ...uint32(centralSize), ...uint32(centralOffset), ...uint16(commentBytes.length), ...commentBytes];
}

/**
 * An archive of `entries`, each { name, method, packed }, where `packed` holds the bytes as stored in the
 * archive (already deflated for a deflated entry); `comment` follows the end record.
 */
export function zipArchive(entries, comment = '') {
  const locals = [];
  const offsets = [];
  for (const entry of entries) {
    offsets.push(locals.length);
    locals.push(...localHeader(entry), ...entry.packed);
  }
  const central = entries.flatMap((entry, index) => centralHeader(entry, offsets[index]));
  return Uint8Array.from([...locals, ...central, ...endRecord(entries.length, central.length, locals.length, comment)]);
}

/** A stored entry of the archive. */
export function storedEntry(name, bytes) {
  return { name, method: STORED, packed: [...bytes] };
}

/** A deflated entry of the archive, compressed as a zip tool would. */
export async function deflatedEntry(name, bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return { name, method: DEFLATED, packed: [...new Uint8Array(await new Response(stream).arrayBuffer())] };
}
