import { IDENTITY_ERROR_CODES, IdentityErrorCode } from '@jobinn/contracts-identity';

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

  switch (rawCode) {
    case 'JOBINN-VALIDATION-PAYLOAD-TOO-LARGE':
    case 'JOBINN-VALIDATION-INVALID-KEY':
    case 'JOBINN-STORAGE-HASH-MISMATCH':
      return {
        type: 'https://jobinn.dev/errors/validation-error',
        title: 'Validation Error',
        status: 400,
        detail: message,
        code: rawCode,
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_UNAUTHORIZED:
    case IDENTITY_ERROR_CODES.AUTH_INVALID_CREDENTIALS:
    case IDENTITY_ERROR_CODES.AUTH_SESSION_EXPIRED:
    case IDENTITY_ERROR_CODES.AUTH_SESSION_REVOKED:
    case IDENTITY_ERROR_CODES.AUTH_INVALID_MAGIC_LINK:
    case IDENTITY_ERROR_CODES.KEY_INVALID:
    case IDENTITY_ERROR_CODES.KEY_REVOKED:
    case IDENTITY_ERROR_CODES.KEY_EXPIRED:
      return {
        type: 'https://jobinn.dev/errors/unauthorized',
        title: 'Unauthorized',
        status: 401,
        detail: message,
        code: rawCode,
        instance,
      };

    case 'JOBINN-FORBIDDEN':
    case IDENTITY_ERROR_CODES.AUTH_FORBIDDEN:
    case IDENTITY_ERROR_CODES.KEY_FORBIDDEN_SCOPE:
      return {
        type: 'https://jobinn.dev/errors/forbidden',
        title: 'Forbidden',
        status: 403,
        detail: message,
        code: rawCode ?? 'JOBINN-FORBIDDEN',
        instance,
      };

    case 'JOBINN-STORAGE-BLOB-MISSING':
    case IDENTITY_ERROR_CODES.ORG_NOT_FOUND:
    case IDENTITY_ERROR_CODES.ORG_PROJECT_NOT_FOUND:
    case IDENTITY_ERROR_CODES.ORG_MEMBERSHIP_NOT_FOUND:
    case IDENTITY_ERROR_CODES.KEY_NOT_FOUND:
      return {
        type: 'https://jobinn.dev/errors/not-found',
        title: 'Resource Not Found',
        status: 404,
        detail: message,
        code: rawCode ?? 'JOBINN-STORAGE-BLOB-MISSING',
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_EMAIL_TAKEN:
    case IDENTITY_ERROR_CODES.ORG_SLUG_TAKEN:
    case IDENTITY_ERROR_CODES.ORG_PROJECT_SLUG_TAKEN:
    case IDENTITY_ERROR_CODES.ORG_ALREADY_MEMBER:
    case IDENTITY_ERROR_CODES.ORG_LAST_OWNER:
      return {
        type: 'https://jobinn.dev/errors/conflict',
        title: 'Conflict',
        status: 409,
        detail: message,
        code: rawCode,
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_PASSWORD_POLICY_VIOLATION:
    case IDENTITY_ERROR_CODES.KEY_INVALID_SCOPE:
    case IDENTITY_ERROR_CODES.ORG_INVITATION_INVALID:
    case IDENTITY_ERROR_CODES.ORG_INVITATION_EXPIRED:
      return {
        type: 'https://jobinn.dev/errors/unprocessable-entity',
        title: 'Unprocessable Entity',
        status: 422,
        detail: message,
        code: rawCode,
        instance,
      };

    case 'JOBINN-UNAVAILABLE':
      return {
        type: 'https://jobinn.dev/errors/service-unavailable',
        title: 'Service Unavailable',
        status: 503,
        detail: message,
        code: rawCode,
        instance,
      };

    case IDENTITY_ERROR_CODES.AUTH_NOT_IMPLEMENTED:
      return {
        type: 'https://jobinn.dev/errors/not-implemented',
        title: 'Not Implemented',
        status: 501,
        detail: message,
        code: rawCode,
        instance,
      };

    default:
      return {
        type: 'https://jobinn.dev/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: message,
        code: 'JOBINN-INTERNAL-ERROR',
        instance,
      };
  }
}
