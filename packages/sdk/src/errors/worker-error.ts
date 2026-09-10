/**
 * @jobinn/sdk — Worker handler errors (P7-04 / P7-10)
 */
import { redactSecrets } from '../auth/api-key.js';

export interface JobinnWorkerErrorOptions {
  retryable?: boolean;
}

/**
 * Thrown by worker job handlers to control fail outcome, error code, and retryability on the server.
 */
export class JobinnWorkerError extends Error {
  readonly code: string;
  readonly retryable: boolean;

  constructor(code: string, message: string, options?: JobinnWorkerErrorOptions) {
    const sanitized = redactSecrets(message);
    super(sanitized);
    this.name = 'JobinnWorkerError';
    this.code = code;
    this.retryable = options?.retryable ?? true;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export { JobinnWorkerError as WorkerError };
