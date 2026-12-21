// Reads the files inside a zip archive, as Garmin Connect "Export original" makes it. Only stored (method 0) and
// deflated (method 8) entries exist there; deflate is undone by the browser (DecompressionStream).
import { ExportError } from '../export/export_error.js';

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const END_RECORD_SIZE = 22;
const MAX_COMMENT_SIZE = 0xffff;
const CENTRAL_HEADER_SIZE = 46;
const LOCAL_HEADER_SIZE = 30;
const STORED = 0;
const DEFLATED = 8;
// An activity file of a watch is a few megabytes at most; an entry that inflates past this is a zip bomb, refused
// before it fills the memory of the browser or of a server that reads uploads.
export const MAX_ENTRY_BYTES = 64 * 1024 * 1024;

function view(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** The end record sits at the very end, after a comment of up to 64 KB. */
function findEndRecord(data) {
  const lowest = Math.max(0, data.byteLength - END_RECORD_SIZE - MAX_COMMENT_SIZE);
  for (let offset = data.byteLength - END_RECORD_SIZE; offset >= lowest; offset -= 1) {
    if (data.getUint32(offset, true) === END_SIGNATURE) {
      return offset;
    }
  }
  return null;
}

function centralEntry(data, bytes, offset) {
  const nameSize = data.getUint16(offset + 28, true);
  const extraSize = data.getUint16(offset + 30, true);
  const commentSize = data.getUint16(offset + 32, true);
  return {
    method: data.getUint16(offset + 10, true),
    compressedSize: data.getUint32(offset + 20, true),
    localOffset: data.getUint32(offset + 42, true),
    name: new TextDecoder().decode(bytes.subarray(offset + CENTRAL_HEADER_SIZE, offset + CENTRAL_HEADER_SIZE + nameSize)),
    next: offset + CENTRAL_HEADER_SIZE + nameSize + extraSize + commentSize,
  };
}

function centralEntries(data, bytes, end) {
  const count = data.getUint16(end + 10, true);
  const entries = [];
  let offset = data.getUint32(end + 16, true);
  for (let index = 0; index < count && data.getUint32(offset, true) === CENTRAL_SIGNATURE; index += 1) {
    const entry = centralEntry(data, bytes, offset);
    entries.push(entry);
    offset = entry.next;
  }
  return entries;
}

function storedBytes(data, bytes, entry) {
  if (data.getUint32(entry.localOffset, true) !== LOCAL_SIGNATURE) {
    throw new RangeError('no local header');
  }
  const start = entry.localOffset + LOCAL_HEADER_SIZE + data.getUint16(entry.localOffset + 26, true) + data.getUint16(entry.localOffset + 28, true);
  return bytes.subarray(start, start + entry.compressedSize);
}

function joined(chunks, size) {
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function collect(reader) {
  const chunks = [];
  let size = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > MAX_ENTRY_BYTES) {
      await reader.cancel();
      throw new RangeError('entry too large');
    }
    chunks.push(read.value);
  }
  return joined(chunks, size);
}

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return collect(stream.getReader());
}

const UNPACK = { [STORED]: async (bytes) => bytes.slice(), [DEFLATED]: inflate };

async function unpacked(data, bytes, entry) {
  const unpack = UNPACK[entry.method];
  if (!unpack) {
    throw new RangeError(`compression method ${entry.method}`);
  }
  return { name: entry.name.split('/').pop(), bytes: await unpack(storedBytes(data, bytes, entry)) };
}

/** The files of an archive whose names pass the filter; throws ExportError unreadable when it is no zip. */
export async function readZip(name, bytes, isWanted) {
  try {
    const data = view(bytes);
    const end = findEndRecord(data);
    if (end === null) {
      throw new RangeError('no end record');
    }
    const wanted = centralEntries(data, bytes, end).filter((entry) => isWanted(entry.name));
    return await Promise.all(wanted.map((entry) => unpacked(data, bytes, entry)));
  } catch (error) {
    throw new ExportError('unreadable', { file: name, reason: error.message });
  }
}
