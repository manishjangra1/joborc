/**
 * Base Domain Error for Storage context per JOBINN-P1-06.
 */

export abstract class StorageDomainError extends Error {
  abstract readonly code: string;
  abstract readonly httpStatus: number;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = this.constructor.name;
  }
}

export class PayloadTooLargeError extends StorageDomainError {
  readonly code = 'JOBINN-VALIDATION-PAYLOAD-TOO-LARGE';
  readonly httpStatus = 400;

  constructor(
    readonly sizeBytes: number,
    readonly maxBytes: number,
  ) {
    super(`Payload size ${sizeBytes} bytes exceeds maximum allowed limit of ${maxBytes} bytes`);
  }
}

export class BlobMissingError extends StorageDomainError {
  readonly code = 'JOBINN-STORAGE-BLOB-MISSING';
  readonly httpStatus = 404;

  constructor(readonly key: string) {
    super(`Referenced storage blob not found for key: ${key}`);
  }
}

export class StorageUnavailableError extends StorageDomainError {
  readonly code = 'JOBINN-UNAVAILABLE';
  readonly httpStatus = 503;

  constructor(message: string, cause?: unknown) {
    super(`Storage backend unavailable: ${message}`, { cause });
  }
}

export class StorageForbiddenError extends StorageDomainError {
  readonly code = 'JOBINN-FORBIDDEN';
  readonly httpStatus = 403;

  constructor(message: string = 'Access to storage object denied') {
    super(message);
  }
}

export class InvalidBlobKeyError extends StorageDomainError {
  readonly code = 'JOBINN-VALIDATION-INVALID-KEY';
  readonly httpStatus = 400;

  constructor(readonly invalidKey: string, reason: string) {
    super(`Invalid storage object key '${invalidKey}': ${reason}`);
  }
}

export class HashMismatchError extends StorageDomainError {
  readonly code = 'JOBINN-STORAGE-HASH-MISMATCH';
  readonly httpStatus = 400;

  constructor(readonly expected: string, readonly actual: string) {
    super(`Blob hash mismatch: expected '${expected}', got '${actual}'`);
  }
}
