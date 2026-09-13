/**
 * @joborc/sdk — Worker handler errors (P7-04 / P7-10)
 */
import { redactSecrets } from '../auth/api-key.js';

export interface JobOrcWorkerErrorOptions {
  retryable?: boolean;
}

/**
 * Thrown by worker job handlers to control fail outcome, error code, and retryability on the server.
 */
export class JobOrcWorkerError extends Error {
  readonly code: string;
  readonly retryable: boolean;

  constructor(code: string, message: string, options?: JobOrcWorkerErrorOptions) {
    const sanitized = redactSecrets(message);
    super(sanitized);
    this.name = 'JobOrcWorkerError';
    this.code = code;
    this.retryable = options?.retryable ?? true;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export { JobOrcWorkerError as WorkerError };
