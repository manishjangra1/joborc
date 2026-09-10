/**
 * @jobinn/cli — Exit Code Mapper (JOBINN-P8-02)
 */
import {
  JobinnError,
  JobinnAuthenticationError,
  JobinnPermissionError,
  JobinnNotFoundError,
  JobinnConflictError,
  JobinnRateLimitError,
  JobinnTransportError,
  JobinnUnavailableError,
  JobinnValidationError,
  JobinnApiError,
} from '@jobinn/sdk';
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
      code: err.code ?? (err.exitCode === ExitCode.USAGE ? 'JOBINN-VALIDATION-ARGV' : 'JOBINN-GENERIC-ERROR'),
      status: err.status,
      title: err.name,
      detail: err.detail ?? err.message,
      requestId: err.requestId,
      retryAfterSec: err.retryAfterSec,
    };
  }

  if (err instanceof JobinnValidationError) {
    return {
      exitCode: ExitCode.USAGE,
      code: err.code || 'JOBINN-VALIDATION-ERROR',
      status: err.status,
      title: 'Validation Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnAuthenticationError) {
    return {
      exitCode: ExitCode.AUTH,
      code: err.code || 'JOBINN-AUTH-UNAUTHENTICATED',
      status: 401,
      title: 'Authentication Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnPermissionError) {
    return {
      exitCode: ExitCode.AUTH,
      code: err.code || 'JOBINN-AUTH-FORBIDDEN',
      status: 403,
      title: 'Permission Denied',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnNotFoundError) {
    return {
      exitCode: ExitCode.NOT_FOUND,
      code: err.code || 'JOBINN-NOT_FOUND-RESOURCE',
      status: 404,
      title: 'Not Found',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnConflictError) {
    return {
      exitCode: ExitCode.CONFLICT,
      code: err.code || 'JOBINN-CONFLICT-RESOURCE',
      status: 409,
      title: 'Conflict',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnRateLimitError) {
    return {
      exitCode: ExitCode.RATE_LIMIT,
      code: err.code || 'JOBINN-RATE_LIMIT-EXCEEDED',
      status: 429,
      title: 'Rate Limit Exceeded',
      detail: err.message,
      requestId: err.requestId,
      retryAfterSec: err.retryAfterSeconds,
    };
  }

  if (err instanceof JobinnTransportError) {
    return {
      exitCode: ExitCode.NETWORK,
      code: err.code || 'JOBINN-TRANSPORT-ERROR',
      title: 'Network Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnUnavailableError) {
    return {
      exitCode: ExitCode.SERVER,
      code: err.code || 'JOBINN-UNAVAILABLE-SERVICE',
      status: err.status || 503,
      title: 'Service Unavailable',
      detail: err.message,
      requestId: err.requestId,
      retryAfterSec: err.retryAfterSeconds,
    };
  }

  if (err instanceof JobinnApiError) {
    const status = err.status || 500;
    const isServer = status >= 500;
    return {
      exitCode: isServer ? ExitCode.SERVER : (status === 400 ? ExitCode.USAGE : ExitCode.GENERIC),
      code: err.code || (isServer ? 'JOBINN-INTERNAL' : 'JOBINN-API-ERROR'),
      status,
      title: isServer ? 'Server Error' : 'API Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof JobinnError) {
    return {
      exitCode: ExitCode.GENERIC,
      code: err.code || 'JOBINN-UNKNOWN',
      title: 'Jobinn Error',
      detail: err.message,
      requestId: err.requestId,
    };
  }

  if (err instanceof Error) {
    if (err.name === 'AbortError' || err.message.includes('aborted') || err.message.includes('canceled')) {
      return {
        exitCode: ExitCode.CANCELED,
        code: 'JOBINN-CANCELED',
        title: 'Canceled',
        detail: err.message,
      };
    }
    return {
      exitCode: ExitCode.GENERIC,
      code: 'JOBINN-INTERNAL',
      title: 'Unexpected Error',
      detail: err.message,
    };
  }

  return {
    exitCode: ExitCode.GENERIC,
    code: 'JOBINN-UNKNOWN',
    title: 'Unknown Error',
    detail: String(err),
  };
}
