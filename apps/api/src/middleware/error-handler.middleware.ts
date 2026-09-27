import { IDENTITY_ERROR_CODES, IdentityErrorCode } from '@joborc/contracts-identity';

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  instance?: string;
  invalidParams?: Array<{ name: string; reason: string }>;
}

export function mapErrorToProblemDetails(err: unknown, instance?: string): ProblemDetails {
  const message = err instanceof Error ? err.message : 'Internal server error';
  const rawCode = (err as unknown as { code?: string })?.code;

  // Prefix matching for Queue Service, Worker Runtime, and domain errors
  if (
    rawCode?.startsWith('JOBORC-VALIDATION-') ||
    rawCode === 'JOBORC-JOB-PAYLOAD_TOO_LARGE' ||
    rawCode === 'JOBORC-STORAGE-HASH-MISMATCH' ||
    rawCode === 'JOBORC-WORKER-INVALID_REQUEST' ||
    rawCode === 'JOBORC-WORKER-SSRF_BLOCKED'
  ) {
    return {
      type: 'https://joborc.dev/errors/validation-error',
      title: 'Validation Error',
      status: 400,
      detail: message,
      code: rawCode,
      instance,
    };
  }

  if (
    rawCode === 'JOBORC-WORKER-LEASE_INVALID' ||
    rawCode === 'JOBORC-WORKER-LEASE_FENCE' ||
    rawCode === 'JOBORC-WORKER-LEASE_FENCE_CONFLICT' ||
    rawCode === 'JOBORC-WORKER-CONFLICT' ||
    rawCode?.startsWith('JOBORC-WORKER-LEASE_')
  ) {
    return {
      type: 'https://joborc.dev/errors/conflict',
      title: 'Conflict',
      status: 409,
      detail: message,
      code: rawCode,
      instance,
    };
  }

  if (
    rawCode?.startsWith('JOBORC-NOT_FOUND-') ||
    rawCode?.startsWith('JOBORC-NOT-FOUND-') ||
    rawCode === 'JOBORC-NOT_FOUND' ||
    (err as unknown as { statusCode?: number })?.statusCode === 404
  ) {
    return {
      type: 'https://joborc.dev/errors/not-found',
      title: 'Resource Not Found',
      status: 404,
      detail: message,
      code: rawCode ?? 'JOBORC-NOT_FOUND',
      instance,
    };
  }

  if (rawCode?.startsWith('JOBORC-CONFLICT-') || rawCode === 'JOBORC-IDEMPOTENCY-CONFLICT') {
    return {
      type: 'https://joborc.dev/errors/conflict',
      title: 'Conflict',
      status: 409,
      detail: message,
      code: rawCode,
      instance,
    };
  }

  switch (rawCode) {
    case 'JOBORC-AUTH-UNAUTHORIZED':
    case IDENTITY_ERROR_CODES.AUTH_UNAUTHORIZED:
    case IDENTITY_ERROR_CODES.AUTH_INVALID_CREDENTIALS:
    case IDENTITY_ERROR_CODES.AUTH_SESSION_EXPIRED:
    case IDENTITY_ERROR_CODES.AUTH_SESSION_REVOKED:
    case IDENTITY_ERROR_CODES.AUTH_INVALID_MAGIC_LINK:
    case IDENTITY_ERROR_CODES.AUTH_EMAIL_VERIFY_INVALID:
    case IDENTITY_ERROR_CODES.AUTH_PASSWORD_RESET_INVALID:
    case IDENTITY_ERROR_CODES.AUTH_TOTP_INVALID:
    case IDENTITY_ERROR_CODES.AUTH_TOTP_PENDING_INVALID:
    case IDENTITY_ERROR_CODES.KEY_INVALID:
    case IDENTITY_ERROR_CODES.KEY_REVOKED:
    case IDENTITY_ERROR_CODES.KEY_EXPIRED:
      return {
        type: 'https://joborc.dev/errors/unauthorized',
        title: 'Unauthorized',
        status: 401,
        detail: message,
        code: rawCode,
        instance,
      };

    case 'JOBORC-RATE_LIMITED':
      return {
        type: 'https://joborc.dev/errors/rate-limited',
        title: 'Too Many Requests',
        status: 429,
        detail: message,
        code: rawCode,
        instance,
      };

    case 'JOBORC-AUTH-FORBIDDEN':
    case 'JOBORC-AUTH-PROJECT_CONTEXT_REQUIRED':
    case 'JOBORC-FORBIDDEN':
    case IDENTITY_ERROR_CODES.AUTH_FORBIDDEN:
    case IDENTITY_ERROR_CODES.AUTH_EMAIL_NOT_VERIFIED:
    case IDENTITY_ERROR_CODES.KEY_FORBIDDEN_SCOPE:
      return {
        type: 'https://joborc.dev/errors/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: message,
        code: rawCode ?? 'JOBORC-FORBIDDEN',
        instance,
      };

    case 'JOBORC-STORAGE-BLOB-MISSING':
    case 'JOBORC-LOGS-NOT-FOUND':
    case IDENTITY_ERROR_CODES.ORG_NOT_FOUND:
    case IDENTITY_ERROR_CODES.ORG_PROJECT_NOT_FOUND:
    case IDENTITY_ERROR_CODES.ORG_MEMBERSHIP_NOT_FOUND:
    case IDENTITY_ERROR_CODES.KEY_NOT_FOUND:
      return {
        type: 'https://joborc.dev/errors/not-found',
        title: 'Resource Not Found',
        status: 404,
        detail: message,
        code: rawCode ?? 'JOBORC-STORAGE-BLOB-MISSING',
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_EMAIL_TAKEN:
    case IDENTITY_ERROR_CODES.ORG_SLUG_TAKEN:
    case IDENTITY_ERROR_CODES.ORG_PROJECT_SLUG_TAKEN:
    case IDENTITY_ERROR_CODES.ORG_ALREADY_MEMBER:
    case IDENTITY_ERROR_CODES.ORG_LAST_OWNER:
      return {
        type: 'https://joborc.dev/errors/conflict',
        title: 'Conflict',
        status: 409,
        detail: message,
        code: rawCode,
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_PASSWORD_POLICY_VIOLATION:
    case IDENTITY_ERROR_CODES.AUTH_TOTP_ALREADY_ENABLED:
    case IDENTITY_ERROR_CODES.AUTH_TOTP_NOT_PENDING:
    case IDENTITY_ERROR_CODES.AUTH_TOTP_NOT_ENABLED:
    case IDENTITY_ERROR_CODES.KEY_INVALID_SCOPE:
    case IDENTITY_ERROR_CODES.ORG_INVITATION_INVALID:
    case IDENTITY_ERROR_CODES.ORG_INVITATION_EXPIRED:
    case 'JOBORC-ORG-INVALID-ROLE':
      return {
        type: 'https://joborc.dev/errors/unprocessable-entity',
        title: 'Unprocessable Entity',
        status: 422,
        detail: message,
        code: rawCode,
        instance,
      };

    case 'JOBORC-FEATURE-DISABLED':
      return {
        type: 'https://joborc.dev/errors/not-found',
        title: 'Not Found',
        status: 404,
        detail: message,
        code: rawCode,
        instance,
      };

    case 'JOBORC-UNAVAILABLE':
      return {
        type: 'https://joborc.dev/errors/service-unavailable',
        title: 'Service Unavailable',
        status: 503,
        detail: message,
        code: rawCode,
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_NOT_IMPLEMENTED:
      return {
        type: 'https://joborc.dev/errors/not-implemented',
        title: 'Not Implemented',
        status: 501,
        detail: message,
        code: rawCode,
        instance,
      };

    default:
      return {
        type: 'https://joborc.dev/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: message,
        code: 'JOBORC-INTERNAL-ERROR',
        instance,
      };
  }
}
