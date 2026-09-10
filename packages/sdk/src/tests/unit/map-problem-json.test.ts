import { describe, it } from 'node:test';
import assert from 'node:assert';
import { mapProblemJson, parseRetryAfter } from '../../errors/map-problem-json.js';
import {
  JobinnAuthenticationError,
  JobinnConflictError,
  JobinnNotFoundError,
  JobinnPermissionError,
  JobinnRateLimitError,
  JobinnUnavailableError,
  JobinnValidationError,
  JobinnApiError,
} from '../../errors/types.js';

describe('Problem+JSON Error Mapping (P7-04 / JOBINN-P1-06)', () => {
  it('maps 400 Validation Error and captures field errors', () => {
    const rawBody = JSON.stringify({
      code: 'JOBINN-VALIDATION-INVALID_PAYLOAD',
      title: 'Validation Error',
      status: 400,
      detail: 'Payload is missing required field "to"',
      errors: [{ field: 'payload.to', message: 'Required' }],
      request_id: 'req-123',
    });

    const err = mapProblemJson({ status: 400, rawBody });
    assert.ok(err instanceof JobinnValidationError);
    assert.strictEqual(err.status, 400);
    assert.strictEqual(err.code, 'JOBINN-VALIDATION-INVALID_PAYLOAD');
    assert.strictEqual(err.requestId, 'req-123');
    assert.strictEqual(err.fieldErrors?.length, 1);
    assert.strictEqual(err.fieldErrors[0].field, 'payload.to');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 401 Unauthorized to JobinnAuthenticationError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBINN-AUTH-INVALID_KEY',
      status: 401,
      detail: 'Invalid API key provided',
    });

    const err = mapProblemJson({ status: 401, rawBody });
    assert.ok(err instanceof JobinnAuthenticationError);
    assert.strictEqual(err.code, 'JOBINN-AUTH-INVALID_KEY');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 403 Forbidden to JobinnPermissionError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBINN-AUTHZ-SCOPE_DENIED',
      status: 403,
      detail: 'Key lacks scope jobs:write',
    });

    const err = mapProblemJson({ status: 403, rawBody });
    assert.ok(err instanceof JobinnPermissionError);
    assert.strictEqual(err.code, 'JOBINN-AUTHZ-SCOPE_DENIED');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 404 Not Found to JobinnNotFoundError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBINN-JOB-NOT_FOUND',
      status: 404,
      detail: 'Job 018f3a74-9f88-7f91-88f1-5f0c5a2c4e11 not found',
    });

    const err = mapProblemJson({ status: 404, rawBody });
    assert.ok(err instanceof JobinnNotFoundError);
    assert.strictEqual(err.code, 'JOBINN-JOB-NOT_FOUND');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 409 Conflict to JobinnConflictError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBINN-CONFLICT-IDEMPOTENCY_FINGERPRINT',
      status: 409,
      detail: 'Idempotency key re-used with different payload',
    });

    const err = mapProblemJson({ status: 409, rawBody });
    assert.ok(err instanceof JobinnConflictError);
    assert.strictEqual(err.code, 'JOBINN-CONFLICT-IDEMPOTENCY_FINGERPRINT');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 429 Rate Limit to JobinnRateLimitError with Retry-After', () => {
    const headers = new Headers({
      'retry-after': '3',
      'x-request-id': 'req-rate-429',
    });
    const rawBody = JSON.stringify({
      code: 'JOBINN-RATE_LIMIT-PROJECT_EXCEEDED',
      status: 429,
      detail: 'Rate limit of 100/s exceeded',
    });

    const err = mapProblemJson({ status: 429, headers, rawBody });
    assert.ok(err instanceof JobinnRateLimitError);
    assert.strictEqual(err.code, 'JOBINN-RATE_LIMIT-PROJECT_EXCEEDED');
    assert.strictEqual(err.retryAfterSeconds, 3);
    assert.strictEqual(err.requestId, 'req-rate-429');
    assert.strictEqual(err.retryable, true);
  });

  it('maps 503 Service Unavailable to JobinnUnavailableError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBINN-DEPENDENCY-UNAVAILABLE',
      status: 503,
      detail: 'Queue storage temporarily unavailable',
    });

    const err = mapProblemJson({ status: 503, rawBody });
    assert.ok(err instanceof JobinnUnavailableError);
    assert.strictEqual(err.retryable, true);
  });

  it('handles non-JSON error bodies gracefully (e.g. 502 HTML from gateway)', () => {
    const rawBody = '<html><body>502 Bad Gateway</body></html>';
    const err = mapProblemJson({ status: 502, rawBody });
    assert.ok(err instanceof JobinnUnavailableError);
    assert.strictEqual(err.status, 502);
    assert.strictEqual(err.retryable, true);
  });

  it('parses Retry-After header variants', () => {
    assert.strictEqual(parseRetryAfter('10'), 10);
    assert.strictEqual(parseRetryAfter(undefined), undefined);
    assert.strictEqual(parseRetryAfter('invalid'), undefined);

    const futureDate = new Date(Date.now() + 5000).toUTCString();
    const parsedSeconds = parseRetryAfter(futureDate);
    assert.ok(typeof parsedSeconds === 'number' && parsedSeconds >= 4 && parsedSeconds <= 6);
  });
});
