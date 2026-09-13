/**
 * @joborc/cli — Exit Code Mapper (JOBORC-P8-02)
 */
import {
  JobOrcError,
  JobOrcAuthenticationError,
  JobOrcPermissionError,
  JobOrcNotFoundError,
  JobOrcConflictError,
  JobOrcRateLimitError,
  JobOrcTransportError,
  JobOrcUnavailableError,
  JobOrcValidationError,
  JobOrcApiError,
} from '@joborc/sdk';
import { ExitCode } from '../types/index.js';
import { CliError } from './cli-error.js';

export interface ExtractedErrorInfo {
  exitCode: ExitCode;
  code: string;
  status?: number;
  title?: string;
  detail: string;
  requestId?: string;
  retryAfterSec?: number;
}

export function mapExitCode(err: unknown): ExitCode {
  return extractErrorInfo(err).exitCode;
}

export function extractErrorInfo(err: unknown): ExtractedErrorInfo {
  if (err instanceof CliError) {
    return {
      exitCode: err.exitCode,
      code: err.code ?? (err.exitCode === ExitCode.USAGE ? 'JOBORC-VALIDATION-ARGV' : 'JOBORC-GENERIC-ERROR'),
      status: err.status,
      title: err.name,
      detail: err.detail ?? err.message,
      requestId: err.requestId,
      retryAfterSec: err.retryAfterSec,
    };
  }

  if (err instanceof JobOrcValidationError) {
    return {
      exitCode: ExitCode.USAGE,
      code: err.code || 'JOBORC-VALIDATION-ERROR',
      status: err.status,
      title: 'Validation Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcAuthenticationError) {
    return {
      exitCode: ExitCode.AUTH,
      code: err.code || 'JOBORC-AUTH-UNAUTHENTICATED',
      status: 401,
      title: 'Authentication Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcPermissionError) {
    return {
      exitCode: ExitCode.AUTH,
      code: err.code || 'JOBORC-AUTH-FORBIDDEN',
      status: 403,
      title: 'Permission Denied',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcNotFoundError) {
    return {
      exitCode: ExitCode.NOT_FOUND,
      code: err.code || 'JOBORC-NOT_FOUND-RESOURCE',
      status: 404,
      title: 'Not Found',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcConflictError) {
    return {
      exitCode: ExitCode.CONFLICT,
      code: err.code || 'JOBORC-CONFLICT-RESOURCE',
      status: 409,
      title: 'Conflict',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcRateLimitError) {
    return {
      exitCode: ExitCode.RATE_LIMIT,
      code: err.code || 'JOBORC-RATE_LIMIT-EXCEEDED',
      status: 429,
      title: 'Rate Limit Exceeded',
      detail: err.message,
      requestId: err.requestId,
      retryAfterSec: err.retryAfterSeconds,
    };
  }

  if (err instanceof JobOrcTransportError) {
    return {
      exitCode: ExitCode.NETWORK,
      code: err.code || 'JOBORC-TRANSPORT-ERROR',
      title: 'Network Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcUnavailableError) {
    return {
      exitCode: ExitCode.SERVER,
      code: err.code || 'JOBORC-UNAVAILABLE-SERVICE',
      status: err.status || 503,
      title: 'Service Unavailable',
      detail: err.message,
      requestId: err.requestId,
      retryAfterSec: err.retryAfterSeconds,
    };
  }

  if (err instanceof JobOrcApiError) {
    const status = err.status || 500;
    const isServer = status >= 500;
    return {
      exitCode: isServer ? ExitCode.SERVER : (status === 400 ? ExitCode.USAGE : ExitCode.GENERIC),
      code: err.code || (isServer ? 'JOBORC-INTERNAL' : 'JOBORC-API-ERROR'),
      status,
      title: isServer ? 'Server Error' : 'API Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobOrcError) {
    return {
      exitCode: ExitCode.GENERIC,
      code: err.code || 'JOBORC-UNKNOWN',
      title: 'JobOrc Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof Error) {
    if (err.name === 'AbortError' || err.message.includes('aborted') || err.message.includes('canceled')) {
      return {
        exitCode: ExitCode.CANCELED,
        code: 'JOBORC-CANCELED',
        title: 'Canceled',
        detail: err.message,
      };
    }
    return {
      exitCode: ExitCode.GENERIC,
      code: 'JOBORC-INTERNAL',
      title: 'Unexpected Error',
      detail: err.message,
    };
  }

  return {
    exitCode: ExitCode.GENERIC,
    code: 'JOBORC-UNKNOWN',
    title: 'Unknown Error',
    detail: String(err),
  };
}
