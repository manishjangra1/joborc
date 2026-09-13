/**
 * @joborc/domain-workers — Worker Domain Errors
 * Strictly per /docs/04-backend/worker-runtime/README.md §21 and /docs/01-engineering/06-error-handling-standards.md
 */

export abstract class WorkerDomainError extends Error {
  abstract readonly code: string;
  abstract readonly httpStatus: number;

  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class WorkerLeaseInvalidError extends WorkerDomainError {
  readonly code = 'JOBORC-WORKER-LEASE_INVALID';
  readonly httpStatus = 409;
}

export class WorkerLeaseFenceError extends WorkerDomainError {
  readonly code = 'JOBORC-WORKER-LEASE_FENCE';
  readonly httpStatus = 409;
}

export class WorkerInvalidRequestError extends WorkerDomainError {
  readonly code = 'JOBORC-VALIDATION-FAILED';
  readonly httpStatus = 400;
}

export class WorkerConcurrencyExhaustedError extends WorkerDomainError {
  readonly code = 'JOBORC-WORKER-CONCURRENCY_EXHAUSTED';
  readonly httpStatus = 429;
}

export class WorkerQueuePausedError extends WorkerDomainError {
  readonly code = 'JOBORC-QUEUE-PAUSED';
  readonly httpStatus = 409;
}

export class WorkerNotFoundError extends WorkerDomainError {
  readonly code = 'JOBORC-WORKER-NOT_FOUND';
  readonly httpStatus = 404;
}

export class WorkerSsrfBlockedError extends WorkerDomainError {
  readonly code = 'JOBORC-WORKER-SSRF_BLOCKED';
  readonly httpStatus = 400;
}
