import { BYTE, STRING, isInvalid, plainNumber } from './base_types.js';
import { DATE_TIME, FIT_EPOCH_SECONDS, SPORT, SPORT_NAMES } from './profile.js';

const BYTE_INVALID = 0xff;
const NUL = '\0';
const REPLACEMENT = /\uFFFD/g;
const utf8 = new TextDecoder('utf-8');

/** Text as the official decoder reads it: bad bytes dropped, trailing NULs cut, several strings as a list. */
export function decodeText(bytes) {
  const text = utf8.decode(Uint8Array.from(bytes)).replace(REPLACEMENT, '');
  const trimmed = text.replace(/\0+$/, '');
  if (!trimmed) {
    return undefined;
  }
  const parts = trimmed.split(NUL);
  return parts.length === 1 ? parts[0] : parts;
}

/** A native field: undefined when the device wrote the "no value" marker in every element. */
export function nativeValue(raw, baseType) {
  if (baseType === STRING) {
    return decodeText(raw);
  }
  if (raw.length > 1) {
    return arrayValue(raw, baseType);
  }
  return isInvalid(raw[0], baseType) ? undefined : plainNumber(raw[0]);
}

function arrayValue(raw, baseType) {
  if (baseType === BYTE) {
    return raw.every((value) => value === BYTE_INVALID) ? undefined : raw;
  }
  const values = raw.map((value) => (isInvalid(value, baseType) ? null : plainNumber(value)));
  return values.every((value) => value === null) ? undefined : values;
}

/** A developer field keeps its raw elements, as the official decoder does: one element is a plain value. */
export function developerValue(raw, baseType) {
  if (baseType === STRING) {
    return decodeText(raw);
  }
  const values = raw.map(plainNumber);
  return values.length === 1 ? values[0] : values;
}

const TRANSFORMS = {
  [DATE_TIME]: (value) => value + FIT_EPOCH_SECONDS,
  [SPORT]: (value) => SPORT_NAMES[value] ?? value,
};

/** Times become seconds since the Unix epoch, enums their names and scaled numbers their real value. */
export function profiledValue(value, field) {
  const transform = TRANSFORMS[field.type];
  if (transform) {
    return transform(value);
  }
  return field.scale ? value / field.scale : value;
}
