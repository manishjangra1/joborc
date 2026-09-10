/**
 * @jobinn/domain-jobs — Domain & Standard Error Definitions
 * Strictly per /docs/04-backend/queue-service/README.md §21 and /docs/01-engineering/06-error-handling-standards.md
 */

export abstract class DomainError extends Error {
  abstract readonly code: string;
  abstract readonly httpStatus: number;

  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class JobNotFoundError extends DomainError {
  readonly code = 'JOBINN-NOT_FOUND-JOB';
  readonly httpStatus = 404;

  constructor(jobId: string) {
    super(`Job '${jobId}' was not found`);
  }
}

export class QueueNotFoundError extends DomainError {
  readonly code = 'JOBINN-NOT_FOUND-QUEUE';
  readonly httpStatus = 404;

  constructor(queueNameOrId: string) {
    super(`Queue '${queueNameOrId}' was not found`);
  }
}

export class QueueAlreadyExistsError extends DomainError {
  readonly code = 'JOBINN-CONFLICT-QUEUE_EXISTS';
  readonly httpStatus = 409;

  constructor(queueName: string) {
    super(`Queue '${queueName}' already exists`);
  }
}

export class IdempotencyConflictError extends DomainError {
  readonly code = 'JOBINN-CONFLICT-IDEMPOTENCY';
  readonly httpStatus = 409;

  constructor(key: string) {
    super(`Idempotency-Key '${key}' was previously used with a different request fingerprint`);
  }
}

export class JobStateConflictError extends DomainError {
  readonly code = 'JOBINN-CONFLICT-STATE';
  readonly httpStatus = 409;

  constructor(message: string) {
    super(message);
  }
}

export class ConcurrencyConflictError extends DomainError {
  readonly code = 'JOBINN-CONFLICT-VERSION';
  readonly httpStatus = 409;

  constructor(message = 'Optimistic concurrency version conflict') {
    super(message);
  }
}

export class LeaseFenceConflictError extends DomainError {
  readonly code = 'JOBINN-CONFLICT-LEASE_FENCE';
  readonly httpStatus = 409;

  constructor(message = 'Lease fence token mismatch or lease expired') {
    super(message);
  }
}

export class PayloadTooLargeError extends DomainError {
  readonly code = 'JOBINN-JOB-PAYLOAD_TOO_LARGE';
  readonly httpStatus = 413;

  constructor(bytes: number, maxBytes: number) {
    super(`Payload size of ${bytes} bytes exceeds maximum allowed limit of ${maxBytes} bytes`);
  }
}

export class ValidationError extends DomainError {
  readonly code: string;
  readonly httpStatus = 400;

  constructor(message: string, code = 'JOBINN-VALIDATION-PAYLOAD') {
    super(message);
    this.code = code;
  }
}
