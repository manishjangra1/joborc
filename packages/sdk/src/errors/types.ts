/**
 * @joborc/sdk — Error hierarchy (P7-04 / JOBORC-P1-06)
 */
import { redactSecrets } from '../auth/api-key.js';

export interface ProblemFieldError {
  field?: string;
  message: string;
  code?: string;
}

export interface ProblemBody {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  code: string;
  request_id?: string;
  errors?: ProblemFieldError[];
  retry_after?: number;
}

export interface JobOrcErrorOptions {
  code: string;
  status?: number;
  title?: string;
  detail?: string;
  requestId?: string;
  retryable?: boolean;
  fieldErrors?: ProblemFieldError[];
  retryAfterSeconds?: number;
  cause?: unknown;
}

/**
 * Base error class for all JobOrc SDK errors.
 * Never leaks Authorization headers or raw secret keys in messages or stringification.
 */
export class JobOrcError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly title?: string;
  readonly detail?: string;
  readonly requestId?: string;
  readonly retryable: boolean;
  readonly fieldErrors?: ProblemFieldError[];
  readonly retryAfterSeconds?: number;

  constructor(message: string, options: JobOrcErrorOptions) {
    const sanitizedMessage = redactSecrets(message);
    super(sanitizedMessage, { cause: options.cause });
    this.name = 'JobOrcError';
    this.code = options.code;
    this.status = options.status;
    this.title = options.title;
    this.detail = options.detail ? redactSecrets(options.detail) : undefined;
    this.requestId = options.requestId;
    this.retryable = options.retryable ?? false;
    this.fieldErrors = options.fieldErrors;
    this.retryAfterSeconds = options.retryAfterSeconds;

    // Preserve prototype chain
    Object.setPrototypeOf(this, new.target.prototype);
  }

  [Symbol.for('nodejs.util.inspect.custom')](): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      status: this.status,
      title: this.title,
      detail: this.detail,
      requestId: this.requestId,
      retryable: this.retryable,
      fieldErrors: this.fieldErrors,
      retryAfterSeconds: this.retryAfterSeconds,
    };
  }
}

/** 400 Bad Request / Client validation errors */
export class JobOrcValidationError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-VALIDATION-CLIENT',
      status: options?.status ?? 400,
      retryable: false,
      ...options,
    });
    this.name = 'JobOrcValidationError';
  }
}
export { JobOrcValidationError as ValidationError };

/** 401 Unauthorized */
export class JobOrcAuthenticationError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-AUTH-UNAUTHORIZED',
      status: options?.status ?? 401,
      retryable: false,
      ...options,
    });
    this.name = 'JobOrcAuthenticationError';
  }
}
export { JobOrcAuthenticationError as AuthenticationError };

/** 403 Forbidden */
export class JobOrcPermissionError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-AUTHZ-FORBIDDEN',
      status: options?.status ?? 403,
      retryable: false,
      ...options,
    });
    this.name = 'JobOrcPermissionError';
  }
}
export { JobOrcPermissionError as PermissionError };
export { JobOrcPermissionError as AuthorizationError };

/** 404 Not Found */
export class JobOrcNotFoundError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-NOT_FOUND',
      status: options?.status ?? 404,
      retryable: false,
      ...options,
    });
    this.name = 'JobOrcNotFoundError';
  }
}
export { JobOrcNotFoundError as NotFoundError };

/** 409 Conflict (idempotency payload fingerprint mismatch, lease expiration, etc.) */
export class JobOrcConflictError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-CONFLICT',
      status: options?.status ?? 409,
      retryable: false,
      ...options,
    });
    this.name = 'JobOrcConflictError';
  }
}
export { JobOrcConflictError as ConflictError };

/** 429 Rate Limit */
export class JobOrcRateLimitError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-RATE_LIMIT',
      status: options?.status ?? 429,
      retryable: true,
      ...options,
    });
    this.name = 'JobOrcRateLimitError';
  }
}
export { JobOrcRateLimitError as RateLimitError };

/** 502/503/504 Service Unavailable / Dependency failure */
export class JobOrcUnavailableError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-SERVICE-UNAVAILABLE',
      status: options?.status ?? 503,
      retryable: true,
      ...options,
    });
    this.name = 'JobOrcUnavailableError';
  }
}
export { JobOrcUnavailableError as UnavailableError };

/** Generic API error fallback (500, unclassified codes) */
export class JobOrcApiError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    const status = options?.status ?? 500;
    super(message, {
      code: options?.code ?? `JOBORC-HTTP-${status}`,
      status,
      retryable: status >= 500 || status === 408,
      ...options,
    });
    this.name = 'JobOrcApiError';
  }
}
export { JobOrcApiError as ApiError };
export { JobOrcApiError as InternalError };

/** Network connection / DNS / socket transport errors */
export class JobOrcTransportError extends JobOrcError {
  constructor(message: string, options?: Partial<JobOrcErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBORC-TRANSPORT-ERROR',
      status: undefined,
      retryable: options?.retryable ?? true,
      ...options,
    });
    this.name = 'JobOrcTransportError';
  }
}
export { JobOrcTransportError as TransportError };
