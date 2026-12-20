// A FIT decoder for the few messages the export reads. It follows the official Garmin SDK in what it keeps
// and drops (see docs/VIEWER.md), and the parity tests hold it to the output of that SDK.
import { BASE_TYPES, BASE_TYPE_MASK, UINT8 } from './base_types.js';
import { ByteReader } from './byte_reader.js';
import { fitCrc } from './crc.js';
import { developerValue, nativeValue, profiledValue } from './field_values.js';
import { FitError } from './fit_error.js';
import { DEVELOPER_DATA_ID, FIELD_DESCRIPTION, LAP, MESSAGES, RECORD, SESSION } from './profile.js';

const HEADER_SIZES = new Set([12, 14]);
const HEADER_WITH_CRC = 14;
const SIGNATURE = '.FIT';
const SIGNATURE_SIZE = 4;
const CRC_SIZE = 2;
const COMPRESSED_TIMESTAMP = 0x80;
const DEFINITION = 0x40;
const DEVELOPER_DATA = 0x20;
const LOCAL_NUMBER = 0x0f;
const LITTLE_ENDIAN = 0;
const KEPT_MESSAGES = [SESSION, LAP, RECORD];
// Field numbers of the developer data id and field description messages.
const DEVELOPER_INDEX = 3;
const DESCRIBED_INDEX = 0;
const DESCRIBED_NUMBER = 1;
const DESCRIBED_BASE_TYPE = 2;
const DESCRIBED_NAME = 3;

/** The session, lap and record messages of a FIT file, each as { native, developer } by field name. */
export function decodeFit(bytes) {
  return new FitDecoder(new ByteReader(bytes)).decode();
}

function readHeader(reader) {
  const size = reader.byte();
  if (!HEADER_SIZES.has(size)) {
    throw new FitError('the file does not start with a FIT header');
  }
  reader.slice(3);
  const dataSize = reader.uint32(true);
  if (String.fromCharCode(...reader.slice(SIGNATURE_SIZE)) !== SIGNATURE) {
    throw new FitError('the file does not carry the FIT signature');
  }
  reader.slice(size === HEADER_WITH_CRC ? CRC_SIZE : 0);
  return { size, dataSize };
}

function requireCrc(bytes, start, end) {
  if (end + CRC_SIZE > bytes.length) {
    throw new FitError('the file is shorter than its header says');
  }
  const stored = bytes[end] | (bytes[end + 1] << 8);
  if (fitCrc(bytes.subarray(start, end)) !== stored) {
    throw new FitError('CRC error');
  }
}

function fieldDefinition(number, size, rawType) {
  const baseType = rawType & BASE_TYPE_MASK;
  if (!(baseType in BASE_TYPES)) {
    throw new FitError('invalid field definition base type');
  }
  const fits = size % BASE_TYPES[baseType].size === 0;
  return { number, size, baseType: fits ? baseType : UINT8 };
}

function developerKey(index, number) {
  return `${index}:${number}`;
}

function profiled(number, native, developer) {
  const profile = MESSAGES[number];
  const known = [...native].filter(([field]) => field in profile);
  const named = known.map(([field, value]) => [profile[field].name, profiledValue(value, profile[field])]);
  return { native: Object.fromEntries(named), developer };
}

class FitDecoder {
  constructor(reader) {
    this.reader = reader;
    this.definitions = new Map();
    this.developerIndexes = new Set();
    this.developerFields = new Map();
    this.messages = Object.fromEntries(KEPT_MESSAGES.map((number) => [number, []]));
    this.handlers = {
      [DEVELOPER_DATA_ID]: (native) => this.addDeveloper(native),
      [FIELD_DESCRIPTION]: (native) => this.describeField(native),
    };
  }

  decode() {
    while (this.reader.position < this.reader.length) {
      this.decodeFile();
    }
    return this.messages;
  }

  decodeFile() {
    const start = this.reader.position;
    const header = readHeader(this.reader);
    const end = start + header.size + header.dataSize;
    requireCrc(this.reader.bytes, start, end);
    while (this.reader.position < end) {
      this.decodeRecord();
    }
    this.reader.slice(CRC_SIZE);
  }

  decodeRecord() {
    const header = this.reader.byte();
    if (header & COMPRESSED_TIMESTAMP) {
      throw new FitError('compressed timestamp messages are not supported');
    }
    if (header & DEFINITION) {
      this.readDefinition(header);
    } else {
      this.readMessage(header);
    }
  }

  readDefinition(header) {
    this.reader.byte();
    const isLittleEndian = this.reader.byte() === LITTLE_ENDIAN;
    const globalNumber = this.reader.uint16(isLittleEndian);
    const fields = this.readCount(() => fieldDefinition(this.reader.byte(), this.reader.byte(), this.reader.byte()));
    const developerFields = header & DEVELOPER_DATA ? this.readCount(() => this.developerFieldDefinition()) : [];
    this.definitions.set(header & LOCAL_NUMBER, { globalNumber, isLittleEndian, fields, developerFields });
  }

  readCount(readOne) {
    const count = this.reader.byte();
    return Array.from({ length: count }, readOne);
  }

  developerFieldDefinition() {
    const number = this.reader.byte();
    const size = this.reader.byte();
    return { number, size, developerIndex: this.reader.byte() };
  }

  readMessage(header) {
    const definition = this.definitions.get(header & LOCAL_NUMBER);
    if (!definition) {
      throw new FitError('invalid local message number');
    }
    const native = this.readNativeFields(definition);
    const developer = this.readDeveloperFields(definition);
    this.store(definition.globalNumber, native, developer);
  }

  readNativeFields({ fields, isLittleEndian }) {
    const values = new Map();
    for (const field of fields) {
      const value = nativeValue(this.reader.values(field.baseType, field.size, isLittleEndian), field.baseType);
      if (value !== undefined) {
        values.set(field.number, value);
      }
    }
    return values;
  }

  readDeveloperFields({ developerFields, isLittleEndian }) {
    const values = {};
    for (const field of developerFields) {
      const description = this.developerFields.get(developerKey(field.developerIndex, field.number));
      const value = description ? this.readDeveloperValue(description, field.size, isLittleEndian) : this.skip(field);
      if (value !== undefined) {
        values[description.name] = value;
      }
    }
    return values;
  }

  readDeveloperValue(description, size, isLittleEndian) {
    return developerValue(this.reader.values(description.baseType, size, isLittleEndian), description.baseType);
  }

  /** A developer field with no description cannot be read, only stepped over. */
  skip(field) {
    this.reader.slice(field.size);
    return undefined;
  }

  store(number, native, developer) {
    if (number in this.handlers) {
      this.handlers[number](native);
    } else if (number in this.messages) {
      this.messages[number].push(profiled(number, native, developer));
    }
  }

  addDeveloper(native) {
    if (native.has(DEVELOPER_INDEX)) {
      this.developerIndexes.add(native.get(DEVELOPER_INDEX));
    }
  }

  /** The first description of a field wins, as in the official decoder. */
  describeField(native) {
    const index = native.get(DESCRIBED_INDEX);
    const key = developerKey(index, native.get(DESCRIBED_NUMBER));
    if (!this.developerIndexes.has(index) || this.developerFields.has(key)) {
      return;
    }
    const name = String(native.get(DESCRIBED_NAME) ?? '');
    this.developerFields.set(key, { name, baseType: native.get(DESCRIBED_BASE_TYPE) & BASE_TYPE_MASK });
  }
}
