/**
 * @jobinn/sdk — Error hierarchy (P7-04 / JOBINN-P1-06)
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

export interface JobinnErrorOptions {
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
 * Base error class for all Jobinn SDK errors.
 * Never leaks Authorization headers or raw secret keys in messages or stringification.
 */
export class JobinnError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly title?: string;
  readonly detail?: string;
  readonly requestId?: string;
  readonly retryable: boolean;
  readonly fieldErrors?: ProblemFieldError[];
  readonly retryAfterSeconds?: number;

  constructor(message: string, options: JobinnErrorOptions) {
    const sanitizedMessage = redactSecrets(message);
    super(sanitizedMessage, { cause: options.cause });
    this.name = 'JobinnError';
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
export class JobinnValidationError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-VALIDATION-CLIENT',
      status: options?.status ?? 400,
      retryable: false,
      ...options,
    });
    this.name = 'JobinnValidationError';
  }
}
export { JobinnValidationError as ValidationError };

/** 401 Unauthorized */
export class JobinnAuthenticationError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-AUTH-UNAUTHORIZED',
      status: options?.status ?? 401,
      retryable: false,
      ...options,
    });
    this.name = 'JobinnAuthenticationError';
  }
}
export { JobinnAuthenticationError as AuthenticationError };

/** 403 Forbidden */
export class JobinnPermissionError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-AUTHZ-FORBIDDEN',
      status: options?.status ?? 403,
      retryable: false,
      ...options,
    });
    this.name = 'JobinnPermissionError';
  }
}
export { JobinnPermissionError as PermissionError };
export { JobinnPermissionError as AuthorizationError };

/** 404 Not Found */
export class JobinnNotFoundError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-NOT_FOUND',
      status: options?.status ?? 404,
      retryable: false,
      ...options,
    });
    this.name = 'JobinnNotFoundError';
  }
}
export { JobinnNotFoundError as NotFoundError };

/** 409 Conflict (idempotency payload fingerprint mismatch, lease expiration, etc.) */
export class JobinnConflictError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-CONFLICT',
      status: options?.status ?? 409,
      retryable: false,
      ...options,
    });
    this.name = 'JobinnConflictError';
  }
}
export { JobinnConflictError as ConflictError };

/** 429 Rate Limit */
export class JobinnRateLimitError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-RATE_LIMIT',
      status: options?.status ?? 429,
      retryable: true,
      ...options,
    });
    this.name = 'JobinnRateLimitError';
  }
}
export { JobinnRateLimitError as RateLimitError };

/** 502/503/504 Service Unavailable / Dependency failure */
export class JobinnUnavailableError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-SERVICE-UNAVAILABLE',
      status: options?.status ?? 503,
      retryable: true,
      ...options,
    });
    this.name = 'JobinnUnavailableError';
  }
}
export { JobinnUnavailableError as UnavailableError };

/** Generic API error fallback (500, unclassified codes) */
export class JobinnApiError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    const status = options?.status ?? 500;
    super(message, {
      code: options?.code ?? `JOBINN-HTTP-${status}`,
      status,
      retryable: status >= 500 || status === 408,
      ...options,
    });
    this.name = 'JobinnApiError';
  }
}
export { JobinnApiError as ApiError };
export { JobinnApiError as InternalError };

/** Network connection / DNS / socket transport errors */
export class JobinnTransportError extends JobinnError {
  constructor(message: string, options?: Partial<JobinnErrorOptions>) {
    super(message, {
      code: options?.code ?? 'JOBINN-TRANSPORT-ERROR',
      status: undefined,
      retryable: options?.retryable ?? true,
      ...options,
    });
    this.name = 'JobinnTransportError';
  }
}
export { JobinnTransportError as TransportError };
