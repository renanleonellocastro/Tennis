// Writes small FIT files byte by byte, so the decoder tests can craft any input, broken ones included.
import { fitCrc } from '../../js/fit/crc.js';

export const HEADER_WITH_CRC = 14;
export const HEADER_WITHOUT_CRC = 12;
export const LITTLE_ENDIAN = 0;
export const BIG_ENDIAN = 1;
export const DEFINITION_FLAG = 0x40;
export const DEVELOPER_FLAG = 0x20;
export const COMPRESSED_TIMESTAMP_FLAG = 0x80;

const PROTOCOL_VERSION = 0x20;
const PROFILE_VERSION = 2132;
const SIGNATURE = '.FIT';
const BYTE_BITS = 8;
const BYTE_MASK = 0xff;
const RESERVED = 0;

/** The bytes of an unsigned integer, lowest first unless big endian is asked for. */
export function unsignedBytes(value, size, architecture = LITTLE_ENDIAN) {
  const bytes = Array.from({ length: size }, (_, index) => Number((BigInt(value) >> BigInt(index * BYTE_BITS)) & 0xffn));
  return architecture === BIG_ENDIAN ? bytes.reverse() : bytes;
}

/** A text field of `size` bytes, padded with NULs. */
export function textBytes(text, size) {
  const encoded = [...new TextEncoder().encode(text)];
  return [...encoded, ...new Array(size - encoded.length).fill(0)];
}

function globalNumberBytes(globalNumber, architecture) {
  return unsignedBytes(globalNumber, 2, architecture);
}

function definedFields(fields) {
  return [fields.length, ...fields.flat()];
}

/**
 * A definition record. `fields` are [number, size, base type] and `developerFields` are
 * [number, size, developer index]; a definition without developer fields leaves the developer flag off.
 */
export function definitionRecord({ local = 0, globalNumber, fields, developerFields = [], architecture = LITTLE_ENDIAN }) {
  const hasDeveloperFields = developerFields.length > 0;
  const header = DEFINITION_FLAG | local | (hasDeveloperFields ? DEVELOPER_FLAG : 0);
  const body = [RESERVED, architecture, ...globalNumberBytes(globalNumber, architecture), ...definedFields(fields)];
  return [header, ...body, ...(hasDeveloperFields ? definedFields(developerFields) : [])];
}

/** A data record of local message `local`, its field bytes given in definition order. */
export function dataRecord(local, ...fieldBytes) {
  return [local, ...fieldBytes.flat()];
}

function headerBytes(headerSize, dataSize) {
  const header = [headerSize, PROTOCOL_VERSION, ...unsignedBytes(PROFILE_VERSION, 2), ...unsignedBytes(dataSize, 4)];
  const signed = [...header, ...textBytes(SIGNATURE, SIGNATURE.length)];
  return headerSize === HEADER_WITH_CRC ? [...signed, ...unsignedBytes(fitCrc(signed), 2)] : signed;
}

/** A whole FIT file: header, the records and the CRC of everything before it. */
export function fitFile(records, headerSize = HEADER_WITH_CRC) {
  const data = records.flat();
  const body = [...headerBytes(headerSize, data.length), ...data];
  return Uint8Array.from([...body, ...unsignedBytes(fitCrc(body), 2)]);
}

/** The bytes of several files one after the other, as a device may chain them. */
export function chainedFiles(...files) {
  return Uint8Array.from(files.flatMap((file) => [...file]));
}

/** A copy of the bytes with one byte changed. */
export function withByte(bytes, index, value) {
  const copy = Uint8Array.from(bytes);
  copy[index] = value & BYTE_MASK;
  return copy;
}

// Field numbers and base types of the developer data id (207) and field description (206) messages.
const DEVELOPER_DATA_ID = 207;
const FIELD_DESCRIPTION = 206;
const DEVELOPER_INDEX_FIELD = 3;
const DESCRIBED_INDEX_FIELD = 0;
const DESCRIBED_NUMBER_FIELD = 1;
const DESCRIBED_BASE_TYPE_FIELD = 2;
const DESCRIBED_NAME_FIELD = 3;
const UINT8_TYPE = 0x02;
const STRING_TYPE = 0x07;
const NAME_SIZE = 16;

/** The definition and data of a developer data id message that announces `developerIndex`. */
export function developerDataId(local, developerIndex) {
  const definition = definitionRecord({ local, globalNumber: DEVELOPER_DATA_ID, fields: [[DEVELOPER_INDEX_FIELD, 1, UINT8_TYPE]] });
  return [...definition, ...dataRecord(local, [developerIndex])];
}

/** The definition of the field description messages written by `fieldDescription`. */
export function fieldDescriptionDefinition(local) {
  const fields = [
    [DESCRIBED_INDEX_FIELD, 1, UINT8_TYPE],
    [DESCRIBED_NUMBER_FIELD, 1, UINT8_TYPE],
    [DESCRIBED_BASE_TYPE_FIELD, 1, UINT8_TYPE],
    [DESCRIBED_NAME_FIELD, NAME_SIZE, STRING_TYPE],
  ];
  return definitionRecord({ local, globalNumber: FIELD_DESCRIPTION, fields });
}

/** One field description message: the name and base type of developer field `number` of `developerIndex`. */
export function fieldDescription(local, { developerIndex, number, baseType, name }) {
  return dataRecord(local, [developerIndex], [number], [baseType], textBytes(name, NAME_SIZE));
}
