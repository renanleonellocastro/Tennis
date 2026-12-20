import { BASE_TYPES } from './base_types.js';
import { FitError } from './fit_error.js';

/** Reads a FIT file front to back; every read past the end is a FitError, never a silent zero. */
export class ByteReader {
  constructor(bytes) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.position = 0;
  }

  get length() {
    return this.bytes.length;
  }

  claim(size) {
    const start = this.position;
    if (start + size > this.bytes.length) {
      throw new FitError(`unexpected end of the file at byte ${start}`);
    }
    this.position = start + size;
    return start;
  }

  byte() {
    return this.view.getUint8(this.claim(1));
  }

  uint16(isLittleEndian) {
    return this.view.getUint16(this.claim(2), isLittleEndian);
  }

  uint32(isLittleEndian) {
    return this.view.getUint32(this.claim(4), isLittleEndian);
  }

  slice(size) {
    const start = this.claim(size);
    return this.bytes.subarray(start, start + size);
  }

  /** The elements of one field: `size` bytes of the base type, as a list. */
  values(baseType, size, isLittleEndian) {
    const { size: elementSize, getter } = BASE_TYPES[baseType];
    const start = this.claim(size);
    const count = Math.floor(size / elementSize);
    return Array.from({ length: count }, (_, index) => this.view[getter](start + index * elementSize, isLittleEndian));
  }
}
