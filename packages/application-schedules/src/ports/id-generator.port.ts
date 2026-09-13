/**
 * @joborc/application-schedules — ID Generator Port (UUIDv7)
 * Strictly per /docs/04-backend/00-index.md §23 INV-06
 */

import { randomUUID } from 'node:crypto';

export interface IdGeneratorPort {
  generate(): string;
}

export class DefaultIdGenerator implements IdGeneratorPort {
  generate(): string {
    return randomUUID();
  }
}
