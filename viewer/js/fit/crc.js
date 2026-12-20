// The CRC of the FIT protocol, four bits at a time, as the protocol document gives it.
const TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01,
  0x8801, 0x4400,
];
const NIBBLE = 0xf;
const NIBBLE_BITS = 4;
const REMAINDER = 0x0fff;

function addNibble(crc, nibble) {
  const low = TABLE[crc & NIBBLE];
  return ((crc >> NIBBLE_BITS) & REMAINDER) ^ low ^ TABLE[nibble];
}

export function fitCrc(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc = addNibble(addNibble(crc, byte & NIBBLE), (byte >> NIBBLE_BITS) & NIBBLE);
  }
  return crc;
}
