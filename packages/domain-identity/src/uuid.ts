import { randomBytes } from 'node:crypto';

/**
 * UUIDv7 generation helper
 * Complies with /docs/04-backend/00-index.md §23 (INV-06) and RFC 9562
 */
export function generateUuidV7(timestamp = Date.now()): string {
  const bytes = randomBytes(16);
  // 48-bit timestamp
  bytes.writeUIntBE(Math.floor(timestamp / 0x100000000), 0, 2);
  bytes.writeUIntBE(timestamp % 0x100000000, 2, 4);

  // version 7: 0111 in bits 4-7 of byte 6
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  // variant 1: 10 in bits 6-7 of byte 8
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
