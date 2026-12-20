// The base types of the FIT protocol, by base type number with the endian bit masked off.
// `invalid` is the "no value" marker; floats have none, they mark a missing value with NaN.

export const BASE_TYPE_MASK = 0x1f;
export const ENUM = 0x00;
export const UINT8 = 0x02;
export const STRING = 0x07;
export const BYTE = 0x0d;

const NO_INVALID = null;

export const BASE_TYPES = Object.freeze({
  0x00: { size: 1, invalid: 0xff, getter: 'getUint8' },
  0x01: { size: 1, invalid: 0x7f, getter: 'getInt8' },
  0x02: { size: 1, invalid: 0xff, getter: 'getUint8' },
  0x03: { size: 2, invalid: 0x7fff, getter: 'getInt16' },
  0x04: { size: 2, invalid: 0xffff, getter: 'getUint16' },
  0x05: { size: 4, invalid: 0x7fffffff, getter: 'getInt32' },
  0x06: { size: 4, invalid: 0xffffffff, getter: 'getUint32' },
  0x07: { size: 1, invalid: 0x00, getter: 'getUint8' },
  0x08: { size: 4, invalid: NO_INVALID, getter: 'getFloat32' },
  0x09: { size: 8, invalid: NO_INVALID, getter: 'getFloat64' },
  0x0a: { size: 1, invalid: 0x00, getter: 'getUint8' },
  0x0b: { size: 2, invalid: 0x0000, getter: 'getUint16' },
  0x0c: { size: 4, invalid: 0x00000000, getter: 'getUint32' },
  0x0d: { size: 1, invalid: 0xff, getter: 'getUint8' },
  0x0e: { size: 8, invalid: 0x7fffffffffffffffn, getter: 'getBigInt64' },
  0x0f: { size: 8, invalid: 0xffffffffffffffffn, getter: 'getBigUint64' },
  0x10: { size: 8, invalid: 0x0000000000000000n, getter: 'getBigUint64' },
});

/** True for the value a field holds when the device had nothing to write. */
export function isInvalid(value, baseType) {
  return Number.isNaN(value) || value === BASE_TYPES[baseType].invalid;
}

/** Big integers are kept as numbers: the export never reads a 64 bit field. */
export function plainNumber(value) {
  return typeof value === 'bigint' ? Number(value) : value;
}
