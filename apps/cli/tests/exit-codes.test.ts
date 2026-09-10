/**
 * @jobinn/cli — Exit Code Mapping Unit Tests (JOBINN-P8-02)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JobinnAuthenticationError,
  JobinnPermissionError,
  JobinnNotFoundError,
  JobinnConflictError,
  JobinnRateLimitError,
  JobinnTransportError,
  JobinnUnavailableError,
  JobinnValidationError,
  JobinnPayloadTooLargeError,
  JobinnApiError,
} from '@jobinn/sdk';
import { mapExitCode, extractErrorInfo } from '../src/errors/map-exit-code.js';
import {
  ArgvError,
  ConfigError,
  DeferredFeatureError,
  DependencyError,
  TimeoutError,
  CanceledError,
} from '../src/errors/cli-error.js';
import { ExitCode } from '../src/types/index.js';

describe('Exit Code Mapping (JOBINN-P8-02 Frozen Taxonomy)', () => {
  it('maps Validation / Argv errors to Exit 2 (USAGE)', () => {
    assert.equal(mapExitCode(new ArgvError('bad flag')), ExitCode.USAGE);
    assert.equal(
      mapExitCode(new JobinnValidationError('Invalid jobType', { code: 'JOBINN-VALIDATION-FIELD' })),
      ExitCode.USAGE
    );
    assert.equal(
      mapExitCode(new JobinnPayloadTooLargeError('Payload exceeds limit', { code: 'JOBINN-JOB-PAYLOAD_TOO_LARGE' })),
      ExitCode.USAGE
    );
  });

  it('maps Authentication & Permission errors to Exit 3 (AUTH)', () => {
    assert.equal(
      mapExitCode(new JobinnAuthenticationError('Unauthenticated', { code: 'JOBINN-AUTH-UNAUTHENTICATED' })),
      ExitCode.AUTH
    );
    assert.equal(
      mapExitCode(new JobinnPermissionError('Forbidden', { code: 'JOBINN-AUTH-FORBIDDEN' })),
      ExitCode.AUTH
    );
  });

  it('maps Not Found errors to Exit 4 (NOT_FOUND)', () => {
    assert.equal(
      mapExitCode(new JobinnNotFoundError('Job not found', { code: 'JOBINN-NOT_FOUND-JOB' })),
      ExitCode.NOT_FOUND
    );
  });

  it('maps Conflict errors to Exit 5 (CONFLICT)', () => {
    assert.equal(
      mapExitCode(new JobinnConflictError('Idempotency conflict', { code: 'JOBINN-CONFLICT-IDEMPOTENCY' })),
      ExitCode.CONFLICT
    );
  });

  it('maps Rate Limit errors to Exit 6 (RATE_LIMIT)', () => {
    const err = new JobinnRateLimitError('Too many requests', {
      code: 'JOBINN-RATE_LIMIT-EXCEEDED',
      retryAfterSeconds: 15,
    });
    assert.equal(mapExitCode(err), ExitCode.RATE_LIMIT);
    assert.equal(extractErrorInfo(err).retryAfterSec, 15);
  });

  it('maps Transport & Network errors to Exit 7 (NETWORK)', () => {
    assert.equal(
      mapExitCode(new JobinnTransportError('Connection reset', { code: 'JOBINN-TRANSPORT-ECONNRESET' })),
      ExitCode.NETWORK
    );
  });

  it('maps Unavailable & 5xx server errors to Exit 8 (SERVER)', () => {
    assert.equal(
      mapExitCode(new JobinnUnavailableError('Service Unavailable', { code: 'JOBINN-UNAVAILABLE' })),
      ExitCode.SERVER
    );
    assert.equal(
      mapExitCode(new JobinnApiError('Internal Error', 500, { code: 'JOBINN-INTERNAL' })),
      ExitCode.SERVER
    );
  });

  it('maps Canceled / SIGINT to Exit 9 (CANCELED)', () => {
    assert.equal(mapExitCode(new CanceledError()), ExitCode.CANCELED);
  });

  it('maps Config errors to Exit 10 (CONFIG)', () => {
    assert.equal(mapExitCode(new ConfigError('Invalid JSON')), ExitCode.CONFIG);
  });

  it('maps Dependency errors to Exit 11 (DEPENDENCY)', () => {
    assert.equal(mapExitCode(new DependencyError('Missing template tool')), ExitCode.DEPENDENCY);
  });

  it('maps Timeout errors to Exit 12 (TIMEOUT)', () => {
    assert.equal(mapExitCode(new TimeoutError('Command deadline reached')), ExitCode.TIMEOUT);
  });

  it('maps Deferred feature errors to Exit 15 (DEFERRED)', () => {
    assert.equal(mapExitCode(new DeferredFeatureError('deploy')), ExitCode.DEFERRED);
  });

  it('maps unmapped generic errors to Exit 1 preserving code', () => {
    const info = extractErrorInfo(new Error('Unknown spontaneous glitch'));
    assert.equal(info.exitCode, ExitCode.GENERIC);
    assert.equal(info.code, 'JOBINN-INTERNAL');
  });
});
