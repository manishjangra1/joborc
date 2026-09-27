import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Principal } from '@joborc/contracts-identity';
import { resolveProjectFromPrincipal } from './resolve-project-from-principal.js';

describe('resolveProjectFromPrincipal', () => {
  it('returns project and org from api_key principal', () => {
    const principal: Principal = {
      type: 'api_key',
      apiKeyId: 'key_1',
      organizationId: 'org_1',
      projectId: 'proj_1',
      scopes: null,
    };

    assert.deepEqual(resolveProjectFromPrincipal(principal), {
      projectId: 'proj_1',
      organizationId: 'org_1',
    });
  });

  it('rejects session principals with JOBORC-AUTH-PROJECT_CONTEXT_REQUIRED', () => {
    const principal: Principal = {
      type: 'user',
      userId: 'user_1',
      sessionId: 'sess_1',
    };

    assert.throws(
      () => resolveProjectFromPrincipal(principal),
      (err: unknown) =>
        err instanceof Error &&
        (err as { code?: string }).code === 'JOBORC-AUTH-PROJECT_CONTEXT_REQUIRED' &&
        (err as { statusCode?: number }).statusCode === 403,
    );
  });
});
