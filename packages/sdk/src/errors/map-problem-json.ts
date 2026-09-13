/**
 * @joborc/sdk — Problem+JSON to typed error mapper (P7-04 / JOBORC-P1-06)
 */
import {
  JobOrcError,
  JobOrcValidationError,
  JobOrcAuthenticationError,
  JobOrcPermissionError,
  JobOrcNotFoundError,
  JobOrcConflictError,
  JobOrcRateLimitError,
  JobOrcUnavailableError,
  JobOrcApiError,
  ProblemBody,
} from './types.js';

/** Maximum error response body size in bytes to read/retain (64KiB) */
export const MAX_ERROR_BODY_BYTES = 65536;

/**
 * Parses a Retry-After header string into seconds.
 * Supports integer seconds or HTTP-date format.
 */
export function parseRetryAfter(headerValue: string | null | undefined): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  const numeric = parseInt(trimmed, 10);
  if (!isNaN(numeric) && numeric >= 0) {
    return numeric;
  }
  const parsedDate = Date.parse(trimmed);
  if (!isNaN(parsedDate)) {
    const diffMs = parsedDate - Date.now();
    return Math.max(0, Math.ceil(diffMs / 1000));
  }
  return undefined;
}

/**
 * Maps an HTTP response and its body to a typed JobOrcError subclass.
 */
export function mapProblemJson(params: {
  status: number;
  headers?: Headers;
  rawBody?: string;
  requestId?: string;
}): JobOrcError {
  const { status, headers, rawBody = '', requestId: passedRequestId } = params;

  // Cap the body read size
  const cappedBody = rawBody.slice(0, MAX_ERROR_BODY_BYTES);

  let problem: ProblemBody | undefined;
  try {
    if (cappedBody.trim().startsWith('{')) {
      problem = JSON.parse(cappedBody) as ProblemBody;
    }
  } catch {
    // Non-JSON body (e.g. 502 HTML from proxy)
  }

  const code = problem?.code ?? `JOBORC-HTTP-${status}`;
  const requestId = problem?.request_id ?? headers?.get('x-request-id') ?? passedRequestId;
  const retryAfterHeader = headers?.get('retry-after');
  const retryAfterSeconds = parseRetryAfter(retryAfterHeader) ?? problem?.retry_after;
  const message = problem?.detail ?? problem?.title ?? (cappedBody.length > 0 ? cappedBody : `HTTP ${status}`);
  const title = problem?.title;
  const detail = problem?.detail;
  const fieldErrors = problem?.errors;

  const errorOpts = {
    code,
    status,
    title,
    detail,
    requestId,
    fieldErrors,
    retryAfterSeconds,
  };

  // 1. Exact or prefix code classifications
  const upperCode = code.toUpperCase();

  if (status === 400 || upperCode.startsWith('JOBORC-VALIDATION')) {
    return new JobOrcValidationError(message, errorOpts);
  }

  if (status === 401 || upperCode.startsWith('JOBORC-AUTH-')) {
    return new JobOrcAuthenticationError(message, errorOpts);
  }

  if (status === 403 || upperCode.startsWith('JOBORC-AUTHZ') || upperCode.startsWith('JOBORC-PERMISSION')) {
    return new JobOrcPermissionError(message, errorOpts);
  }

  if (status === 404 || upperCode.includes('NOT_FOUND')) {
    return new JobOrcNotFoundError(message, errorOpts);
  }

  if (status === 409 || upperCode.includes('CONFLICT') || upperCode.includes('LEASE')) {
    return new JobOrcConflictError(message, errorOpts);
  }

  if (status === 429 || upperCode.startsWith('JOBORC-RATE_LIMIT')) {
    return new JobOrcRateLimitError(message, errorOpts);
  }

  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    status === 408 ||
    upperCode.startsWith('JOBORC-DEPENDENCY') ||
    upperCode === 'JOBORC-SERVICE-UNAVAILABLE'
  ) {
    return new JobOrcUnavailableError(message, errorOpts);
  }

  // 2. Status fallback for 5xx or unclassified
  return new JobOrcApiError(message, errorOpts);
}
