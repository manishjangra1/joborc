/**
 * @jobinn/domain-workers — Worker Identity
 * Strictly per /docs/04-backend/worker-runtime/README.md §32 and /docs/04-backend/worker-runtime/api.md §26
 */

import { WorkerInvalidRequestError } from './errors.js';

export class WorkerIdentity {
  readonly value: string;

  constructor(value: string) {
    if (!value || typeof value !== 'string') {
      throw new WorkerInvalidRequestError('workerId is required and must be a non-empty string');
    }
    const trimmed = value.trim();
    if (trimmed.length < 1 || trimmed.length > 128) {
      throw new WorkerInvalidRequestError('workerId must be between 1 and 128 characters');
    }
    this.value = trimmed;
  }

  toString(): string {
    return this.value;
  }

  equals(other: WorkerIdentity): boolean {
    return this.value === other.value;
  }
}
