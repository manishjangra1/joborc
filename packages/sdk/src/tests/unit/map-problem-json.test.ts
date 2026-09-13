import { describe, it } from 'node:test';
import assert from 'node:assert';
import { mapProblemJson, parseRetryAfter } from '../../errors/map-problem-json.js';
import {
  JobOrcAuthenticationError,
  JobOrcConflictError,
  JobOrcNotFoundError,
  JobOrcPermissionError,
  JobOrcRateLimitError,
  JobOrcUnavailableError,
  JobOrcValidationError,
  JobOrcApiError,
} from '../../errors/types.js';

describe('Problem+JSON Error Mapping (P7-04 / JOBORC-P1-06)', () => {
  it('maps 400 Validation Error and captures field errors', () => {
    const rawBody = JSON.stringify({
      code: 'JOBORC-VALIDATION-INVALID_PAYLOAD',
      title: 'Validation Error',
      status: 400,
      detail: 'Payload is missing required field "to"',
      errors: [{ field: 'payload.to', message: 'Required' }],
      request_id: 'req-123',
    });

    const err = mapProblemJson({ status: 400, rawBody });
    assert.ok(err instanceof JobOrcValidationError);
    assert.strictEqual(err.status, 400);
    assert.strictEqual(err.code, 'JOBORC-VALIDATION-INVALID_PAYLOAD');
    assert.strictEqual(err.requestId, 'req-123');
    assert.strictEqual(err.fieldErrors?.length, 1);
    assert.strictEqual(err.fieldErrors[0].field, 'payload.to');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 401 Unauthorized to JobOrcAuthenticationError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBORC-AUTH-INVALID_KEY',
      status: 401,
      detail: 'Invalid API key provided',
    });

    const err = mapProblemJson({ status: 401, rawBody });
    assert.ok(err instanceof JobOrcAuthenticationError);
    assert.strictEqual(err.code, 'JOBORC-AUTH-INVALID_KEY');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 403 Forbidden to JobOrcPermissionError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBORC-AUTHZ-SCOPE_DENIED',
      status: 403,
      detail: 'Key lacks scope jobs:write',
    });

    const err = mapProblemJson({ status: 403, rawBody });
    assert.ok(err instanceof JobOrcPermissionError);
    assert.strictEqual(err.code, 'JOBORC-AUTHZ-SCOPE_DENIED');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 404 Not Found to JobOrcNotFoundError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBORC-JOB-NOT_FOUND',
      status: 404,
      detail: 'Job 018f3a74-9f88-7f91-88f1-5f0c5a2c4e11 not found',
    });

    const err = mapProblemJson({ status: 404, rawBody });
    assert.ok(err instanceof JobOrcNotFoundError);
    assert.strictEqual(err.code, 'JOBORC-JOB-NOT_FOUND');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 409 Conflict to JobOrcConflictError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBORC-CONFLICT-IDEMPOTENCY_FINGERPRINT',
      status: 409,
      detail: 'Idempotency key re-used with different payload',
    });

    const err = mapProblemJson({ status: 409, rawBody });
    assert.ok(err instanceof JobOrcConflictError);
    assert.strictEqual(err.code, 'JOBORC-CONFLICT-IDEMPOTENCY_FINGERPRINT');
    assert.strictEqual(err.retryable, false);
  });

  it('maps 429 Rate Limit to JobOrcRateLimitError with Retry-After', () => {
    const headers = new Headers({
      'retry-after': '3',
      'x-request-id': 'req-rate-429',
    });
    const rawBody = JSON.stringify({
      code: 'JOBORC-RATE_LIMIT-PROJECT_EXCEEDED',
      status: 429,
      detail: 'Rate limit of 100/s exceeded',
    });

    const err = mapProblemJson({ status: 429, headers, rawBody });
    assert.ok(err instanceof JobOrcRateLimitError);
    assert.strictEqual(err.code, 'JOBORC-RATE_LIMIT-PROJECT_EXCEEDED');
    assert.strictEqual(err.retryAfterSeconds, 3);
    assert.strictEqual(err.requestId, 'req-rate-429');
    assert.strictEqual(err.retryable, true);
  });

  it('maps 503 Service Unavailable to JobOrcUnavailableError', () => {
    const rawBody = JSON.stringify({
      code: 'JOBORC-DEPENDENCY-UNAVAILABLE',
      status: 503,
      detail: 'Queue storage temporarily unavailable',
    });

    const err = mapProblemJson({ status: 503, rawBody });
    assert.ok(err instanceof JobOrcUnavailableError);
    assert.strictEqual(err.retryable, true);
  });

  it('handles non-JSON error bodies gracefully (e.g. 502 HTML from gateway)', () => {
    const rawBody = '<html><body>502 Bad Gateway</body></html>';
    const err = mapProblemJson({ status: 502, rawBody });
    assert.ok(err instanceof JobOrcUnavailableError);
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
